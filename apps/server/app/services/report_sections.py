"""Read signed text without expanding suggestions or inferring normal anatomy."""
import re

ANATOMY = {
    "Right cerebral hemisphere": ("Right frontal lobe", "Right parietal lobe", "Right temporal lobe", "Right occipital lobe"),
    "Left cerebral hemisphere": ("Left frontal lobe", "Left parietal lobe", "Left temporal lobe", "Left occipital lobe"),
    "Deep structures": ("Basal ganglia", "Thalami", "Internal capsules", "Corpus callosum"),
    "Posterior fossa": ("Brainstem", "Cerebellum"),
    "Ventricles and extra-axial spaces": ("Ventricles", "Midline", "Sulci and cisterns", "Extra-axial spaces"),
    "Vessels and hemorrhage": ("Vessels", "Hemorrhage"),
    "Skull base and surroundings": ("Sella and pituitary", "Orbits", "Sinuses and mastoids", "Skull and scalp"),
    "Other findings": ("Other findings",),
}
LESION = ("Location", "Number", "Size", "Structure", "Diffusion", "FLAIR", "Margins",
          "Enhancement", "Invasion", "Mass effect")
DIAGNOSIS = ("Complications", "Stage", "Severity", "Differential diagnosis")
DECISION = ("Further investigations", "Intervention", "Follow-up")


def sections(note):
    parts = re.split(r"^(Technique|Findings|Impression|Recommendation):[ \t]*",
                     (note or "").replace("\r", "").strip(), flags=re.M)
    result = {"Findings": parts[0], "Technique": "", "Impression": "", "Recommendation": ""}
    for name, value in zip(parts[1::2], parts[2::2]):
        result[name] = (result[name] + "\n" + value).strip()
    return result


def fields(text):
    result = {}
    for line in text.splitlines():
        label, sep, value = line.lstrip(" •-\t").partition(":")
        if sep and value.strip():
            key = label.strip().lower()
            result[key] = (result.get(key, "") + "\n" + value.strip()).strip()
    return result


def review_gaps(note):
    data = sections(note)
    findings = fields(data["Findings"])
    missing = re.compile(r"^(?:not (?:read|recorded|assessed|evaluated)|unknown|unavailable|pending|undetermined|n/a$|—$)", re.I)

    def gaps(labels, source):
        return [label for label in labels if not source.get(label.lower()) or missing.match(source[label.lower()])]

    def status(labels, section):
        absent = gaps(labels, fields(data[section]))
        if not data[section] or missing.match(data[section]):
            return "Section not documented"
        if not absent:
            return "Fields present"
        return "Check " + ", ".join(absent[:2]).lower() + (f" +{len(absent)-2}" if len(absent)>2 else "")

    count = len(gaps([label for group in ANATOMY.values() for label in group], findings))
    return {"Detection": f"{count} fields to verify" if count else "Fields present",
            "Description": status(LESION, "Findings"),
            "Diagnosis": status(DIAGNOSIS, "Impression"),
            "Decision": status(DECISION, "Recommendation")}
