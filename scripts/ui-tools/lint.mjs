import postcss from "postcss";
import fs from "node:fs";
import stylelint from "stylelint";
import { ESLint } from "eslint";
import parser from "@typescript-eslint/parser";
import { limits } from "../../ui-audit.config.ts";
const declared=new Set([...fs.readFileSync("apps/web/src/styles/design-tokens.css","utf8").matchAll(/(--[\w-]+)\s*:/g)].map(m=>m[1]));
export function selectionValue(value,aliases=new Map(),seen=new Set()){
 const name=/^var\(\s*(--[\w-]+)\s*\)$/.exec(value.trim())?.[1];
 if(!name||seen.has(name))return false;
 if(declared.has(name))return true;
 const references=aliases.get(name);
 return !!references?.length && references.every(v=>selectionValue(v,aliases,new Set([...seen,name])));
}
const sourceRule="project/selection-token";
const aliases=new Map();
const source=stylelint.createPlugin(sourceRule,()=> (root,result)=>{
 const fail=node=>stylelint.utils.report({ruleName:sourceRule,result,node,message:"Use a declared selection token: "+node.value});
 root.walkDecls(/^--/,node=>{
 if(declared.has(node.prop)) fail(node);

 });
 root.walkDecls(/^(background(-color)?|color|border(-(top|right|bottom|left))?(-color)?)$/,node=>{
 let rule=node.parent;
 while(rule&&!/(\.active\b|\.selected\b|\.is-(active|selected)\b|\.rad-shift\b|\.callout\b|\[aria-(pressed|current|selected)\b)/.test(rule.selector||""))rule=rule.parent;
 if(!rule)return;
 if(node.value.endsWith(" CanvasText") && rule.parent?.params==="(forced-colors: active)")return;
 const value=node.value.replace(/^(?:(?:solid|dashed|dotted|[\d.]+px|var\(--ds-border-width\))\s+)+/,"").trim();
 if(!/^(none|0|inherit|transparent|currentColor)$/i.test(value)&&!selectionValue(value,aliases))fail(node)
 });
});
export async function scan() {
  aliases.clear();
  for(const f of fs.readdirSync("apps/web/src",{recursive:true}).filter(x=>x.endsWith(".css"))){
    postcss.parse(fs.readFileSync("apps/web/src/"+f,"utf8")).walkDecls(/^--/,d=>aliases.set(d.prop,[...(aliases.get(d.prop)||[]),d.value]));
  }
  const name = "project/spacing";
  const spacing = stylelint.createPlugin(
    name,
    () => (root, result) =>
      root.walkDecls(
        /^(margin|padding|gap|row-gap|column-gap|inset)(-|$)/,
        (node) => {
          for (const [n] of node.value.matchAll(/\b\d+(?:\.\d+)?px/g))
            if (![0, ...limits.space].includes(parseFloat(n)))
              stylelint.utils.report({
                ruleName: name,
                result,
                node,
                message: "Off-scale spacing " + n,
              });
        },
      ),
  );
  const css = await stylelint.lint({
    files: ["apps/web/src/**/*.css","!apps/web/src/styles/design-tokens.css"],
    ignoreFiles: "**/design-tokens.css",
    config: {
      plugins: [spacing,source],
      rules: {
        [sourceRule]: true, [name]: true,
        "declaration-no-important": true,
        "color-no-hex": true,
        "function-disallowed-list": ["rgb", "rgba"],
      },
    },
  });
  const eslint = new ESLint({
    overrideConfigFile: true,
    overrideConfig: [
      {
        files: ["**/*.{ts,tsx,jsx,js}"],
        languageOptions: {
          parser,
          parserOptions: { ecmaFeatures: { jsx: true } },
        },
        rules: {
          "no-restricted-syntax": [
            "error",
            {
              selector:
                'JSXAttribute[name.name="style"] Property[key.name=/^(display|position|margin|padding|gap|grid|flex|width|height|top|left|right|bottom|inset|zIndex)/]',
              message: "Inline layout",
            },
            {
              selector: "Literal[value=/#([a-fA-F0-9]{3,8})\\b|rgba?\\(/]",
              message: "Literal color",
            },
          ],
        },
      },
    ],
  });
  const js = await eslint.lintFiles(["apps/web/src/**/*.{tsx,ts,jsx,js}"]);
  return [
    ...css.results.flatMap((r) =>
      r.warnings.map((w) => [r.source, w.line, w.rule, w.text]),
    ),
    ...js.flatMap((r) =>
      r.messages.map((w) => [r.filePath, w.line, w.ruleId, w.message]),
    ),
  ].map(([file, ...rest]) => [file.slice(file.indexOf("apps")), ...rest]);
}
