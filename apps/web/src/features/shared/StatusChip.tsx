type Tone = "good" | "warn" | "bad" | "neutral";
export function StatusChip({label,tone,className}:{
  label:string;
  tone:Tone;
  className?:string;
}){
  return <span className={className} data-status={tone} data-tone={{good:"green",warn:"yellow",bad:"red",neutral:""}[tone]}>{label || "Unknown"}</span>;
}
