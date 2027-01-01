// Run from the repo root. Only write a new candidate in the temporary directory.
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { fileURLToPath } = require("node:url");
const { createHash } = require("node:crypto");
const target = path.resolve("docs/ui-review-log.md");
const round = "2026-12-29T17:00:16.010Z";
const manifest = JSON.parse(fs.readFileSync("artifacts/ui/manifest.json", "utf8"));
const keys = new Map(manifest.map(m => [m.path, m.hash]));
if (keys.size !== 812 || manifest.length !== 812 || manifest.some(m => m.round !== round))
  throw Error("Unexpected manifest. No recovery file written.");
const digest = file => createHash("sha256").update(fs.readFileSync(file)).digest("hex");
const read = file => fs.readFileSync(file, "utf8");
const rows = text => text.split(/\r?\n/).flatMap(line => {
  const [, date, file, hash, note, resolution, session] = line.split("|").map(s => s.trim());
  if (!/^\d{4}-\d\d-\d\d$/.test(date) || !Number.isFinite(Date.parse(date)) ||
      !note || /^(pending|not reviewed|todo|looks fine|no defect found)[.!]?$/i.test(note) ||
      !/^resolution: (full|thumb)$/.test(resolution) || !session || !/^[a-f0-9]{64}$/.test(hash))
    return [];
  return [{ file, hash, session, line }];
});
const extra = rows(read(path.join(__dirname, "pr4-170016.rows.txt")));
if (new Set(extra.map(r => r.file)).size !== 30 || extra.length !== 30 ||
    extra.some(r => r.session !== round || keys.get(r.file) !== r.hash))
  throw Error("Recovery rows incomplete or inconsistent. No file written.");
const sources = new Set([target, ...process.argv.slice(2).map(p => path.resolve(p))]);
const normalize = p => path.resolve(p).normalize("NFC").toLowerCase();
// Inspect only this log in local Git history, including untracked stash parents.
// No checkout, network operation or write to the repository.
const {execFileSync} = require("node:child_process");
const git = args => {
  try {
    return execFileSync("git", ["--no-pager", "--no-optional-locks", ...args], {
      encoding:"utf8", stdio:["ignore","pipe","ignore"], maxBuffer:32*1024*1024,
      env:{...process.env,GIT_NO_LAZY_FETCH:"1"}
    }).trim();
  } catch { return ""; }
};
let cache;
function keepCopy(text) {
  if (!text || text.includes("\0") || !rows(text).length) return;
  cache ??= fs.mkdtempSync(path.join(os.tmpdir(),"pr4-history-"));
  const file = path.join(cache,createHash("sha256").update(text).digest("hex")+".md");
  if (!sources.has(file)) fs.writeFileSync(file,text,{flag:"wx"});
  sources.add(file);
}
const logPath = "docs/ui-review-log.md";
const commits = git(["log","--all","--reflog","--full-history","--format=%H","--",logPath]);
const stashes = git(["stash","list","--format=%H"]);
const ids = s => s.split(/\s+/).filter(id => /^[0-9a-f]{40,64}$/.test(id));
const refs = new Set([...ids(commits),...ids(stashes).flatMap(id=>[id,id+"^2",id+"^3"])]);
for (const ref of refs) keepCopy(git(["show",ref+":"+logPath]));
console.log("Git history and stash references checked",refs.size);
for (const name of fs.readdirSync(path.dirname(target))) {
  if (/^ui-review-log[ ._-].*\.(md|bak|txt)$/i.test(name))
    sources.add(path.join(path.dirname(target),name));
}
for (const editor of ["Code", "Code - Insiders", "Cursor"]) {
  if (!process.env.APPDATA) break;
  const backups = path.join(process.env.APPDATA, editor, "Backups");
  if (fs.existsSync(backups)) {
    for (const workspace of fs.readdirSync(backups,{withFileTypes:true})) {
      if (!workspace.isDirectory()) continue;
      const dir = path.join(backups,workspace.name,"file");
      if (!fs.existsSync(dir)) continue;
      for (const entry of fs.readdirSync(dir,{withFileTypes:true})) {
        if (!entry.isFile()) continue;
        let fd;
        try {
          const file = path.join(dir,entry.name);
          fd = fs.openSync(file,"r");
          const header = Buffer.alloc(4096);
          const count = fs.readSync(fd,header,0,header.length,0);
          const uri = header.toString("utf8",0,count).split(/\s/,1)[0];
          if (!uri.endsWith("/ui-review-log.md") || normalize(fileURLToPath(uri)) !== normalize(target)) continue;
          const data = read(file);
          keepCopy(data.slice(data.indexOf("\n")+1));
        } catch { continue; } finally { if (fd !== undefined) fs.closeSync(fd); }
      }
    }
  }
  const root = path.join(process.env.APPDATA, editor, "User", "History");
  if (!fs.existsSync(root)) continue;
  for (const dir of fs.readdirSync(root, {withFileTypes:true})) {
    if (!dir.isDirectory()) continue;
    const folder = path.join(root, dir.name);
    const index = path.join(folder, "entries.json");
    try {
      const meta = read(index);
      if (!meta.includes("ui-review-log.md")) continue;
      const {resource,entries} = JSON.parse(meta);
      if (normalize(fileURLToPath(resource)) !== normalize(target)) continue;
      for (const {id} of entries) {
        if (path.basename(id) === id && id.endsWith(".md")) sources.add(path.join(folder,id));
      }
    } catch { continue; }
  }
}
let best;
for (const source of sources) {
  if (!fs.existsSync(source)) { console.log("Missing",source); continue; }
  if (!fs.statSync(source).isFile()) continue;
  const text = read(source);
  if (!text.trim() || /[\0\uFFFD]/.test(text)) { console.log("Invalid bytes",source); continue; }
  const history = rows(text);
  if (!history.length) continue;
  const latest = new Map(history.map(r => [r.file,r]));
  const additions = extra.filter(r => latest.get(r.file)?.session !== round);
  for (const r of additions) latest.set(r.file,r);
  const missing = manifest.filter(m => latest.get(m.path)?.hash !== m.hash);
  console.log("Rows",history.length,"to append",additions.length,"remaining",missing.length,source);
  if (!best || missing.length < best.missing.length ||
      (missing.length === best.missing.length && history.length > best.history.length))
    best = {source,text,history,additions,missing};
}
if (!best) { console.log("No usable history. Supply a previous OneDrive copy as an argument."); process.exitCode=1; }
else if (best.missing.length) {
  console.log("Best source",best.source,"still missing",best.missing.length);
  console.log(best.missing.slice(0,5).map(m => m.path));
  process.exitCode=1;
} else {
  for (const m of manifest) {
    if (!/^artifacts\/ui\/[a-z0-9-]+\/\d+x\d+-[a-z0-9-]+\.png$/.test(m.path) || digest(m.path) !== m.hash)
      throw Error("Check PNG " + m.path);
  }
  const folder = fs.mkdtempSync(path.join(os.tmpdir(),"pr4-review-"));
  const dest = path.join(folder,"ui-review-log.md");
  const nl = best.text.includes("\r\n") ? "\r\n" : "\n";
  const add = best.additions.map(r => r.line + nl).join("");
  const output = best.text + (add && !best.text.endsWith("\n") ? nl : "") + add;
  fs.writeFileSync(dest,output,{flag:"wx"});
  if (read(dest) !== output) throw Error("Temporary file verification failed.");
  console.log("812 PNGs matched. Original unchanged.", {source:best.source, candidate:dest, sha256:digest(dest)});
}
