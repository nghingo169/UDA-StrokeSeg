from datetime import date, timedelta
from secrets import token_hex

from psycopg.types.json import Jsonb

from .manifest import uid


def seed_intake(conn, plan: dict) -> None:
    anchor = plan["anchor"]
    users = dict(conn.execute("SELECT username,user_id FROM app_user WHERE is_active"))
    roles = dict(conn.execute("SELECT role_code,role_id FROM role"))
    extra = uid("user", 1)
    conn.execute("""INSERT INTO app_user(user_id,username,full_name,email,is_active)
                    VALUES (%s,'syn36.review','Demo Review','review@example.invalid',false)""", (extra,))
    for role in ("radiologist","physician"):
        conn.execute("INSERT INTO user_role(user_id,role_id) VALUES (%s,%s)", (extra, roles[role]))
    if conn.execute("SELECT count(*) FROM user_role").fetchone()[0] < 9:
        conn.execute("""INSERT INTO app_user(user_id,username,full_name,email,is_active)
                     VALUES (%s,'syn36.archive','Demo Archive','archive@example.invalid',false)""",
                     (uid("user",2),))
        conn.execute("INSERT INTO user_role(user_id,role_id) VALUES (%s,%s)", (uid("user",2),roles["physician"]))
    for name in ("lena.morgan","maya.harris","thomas.nguyen","alex.nguyen"):
        for status in ("EXPIRED","REVOKED"):
            conn.execute("""INSERT INTO user_session(session_id,user_id,token_hash,expires_at,status,last_state)
                         VALUES (%s,%s,%s,%s,%s,%s)""",
                         (uid("session", name+status), users[name], token_hex(32),
                          anchor-timedelta(days=2), status, Jsonb({"status":status})))
    for i in range(2):
        conn.execute("""INSERT INTO site_source(site_id,site_code,site_name,site_type,timezone,description)
                     VALUES (%s,%s,%s,'Hospital','Asia/Ho_Chi_Minh','Synthetic imaging center')""",
                     (uid("site",i), f"SYN36-{i}", f"Demo Center {i+1}"))
    for i in range(4):
        conn.execute("""INSERT INTO scanner(scanner_id,site_id,vendor,model_name,field_strength,protocol_config)
                     VALUES (%s,%s,%s,%s,%s,%s)""", (uid("scanner",i),uid("site",i%2),
                     ("GE","Siemens")[i%2],f"Demo MRI {i+1}",1.5 if i<2 else 3,
                     Jsonb({"sequences":["DWI","ADC","FLAIR"]})))
    reasons = {"SYN36_PROTOCOL":"Protocol metadata mismatch","SYN36_AFFINE":"Inconsistent orientation"}
    for code, description in reasons.items():
        conn.execute("""INSERT INTO reason(reason_id,reason_code,reason_type,description)
                     VALUES (%s,%s,'QC',%s)""", (uid("reason",code),code,description))
    for case in plan["cases"]:
        n, key, sid, at = (case[k] for k in ("n","key","study_id","at"))
        p = n if n<=30 else n-6
        ref = f"SYN-P{p:03}"
        sex = "Female" if p%2 else "Male"
        dob = date(anchor.year-45-p,1,1)
        if n<=30:
            conn.execute("""INSERT INTO patient(patient_id,external_patient_ref,patient_name,gender,dob,
                         medical_record_no,email,address,current_status,allergies,blood_group)
                         VALUES (%s,%s,%s,%s,%s,%s,%s,'Demo district','Active','Unknown',%s)""",
                         (case["patient_id"],ref,f"Demo BN {p:03}",sex,dob,ref,f"p{p}@example.invalid",
                          ("A","B","AB","O")[p%4]))
        status = ("Quarantined" if n<=4 else "Validated" if n<=6 else "Failed" if n<=8
                  else "Critical" if n==9 else "SignedOff" if n>=21 else "Pending")
        state = ("SignedOff" if n>=21 else "AwaitingReview" if n>=9 else "InProgress")
        user = users["priya.shah" if n==9 else "lena.morgan"]
        clinical = dict(patient=ref,age=at.year-dob.year,sex=sex,received=at.strftime("%H:%M"),
                        case_state=state,missing_inputs=[],series=["DWI","ADC","FLAIR"])
        conn.execute("""INSERT INTO study(study_id,external_id,patient_id,site_id,scanner_id,accession_number,
             accession_no,study_instance_uid,acquired_at,admission_at,symptom_onset_time,status,stroke_type,
             qc_status,qc_details,assigned_user_id,clinical_data,baseline_nihss,pre_stroke_mrs,
             ward_bed,ward_room,ward_block,created_at,updated_at)
             VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,'AIS',%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)""",
             (sid,key,case["patient_id"],uid("site",n%2),uid("scanner",n%4),key,key,f"2.25.{sid.int}",
              at,at-timedelta(minutes=20),at-timedelta(hours=2),status,"FAILED" if n<=4 else "PASSED",
              Jsonb({"synthetic":True}),user,Jsonb(clinical),n%20,n%4,str(n%4+1),str(101+n//4),
              "AB"[n%2],at,at))
        conn.execute("""INSERT INTO audit_log(log_id,study_id,user_id,action,entity_type,created_at,payload_snapshot)
                     VALUES (%s,%s,%s,'study.received',%s,%s,%s)""",
                     (uid("audit",n),sid,user,key,at,Jsonb({"result":"OK"})))
        holds = 2 if n==12 else int(n<=4 or n==13)
        for i in range(holds):
            code = "SYN36_PROTOCOL" if n<=2 or (n==12 and not i) else "SYN36_AFFINE"
            start = at+timedelta(seconds=i*20)
            conn.execute("""INSERT INTO quarantine_log(quarantine_id,study_id,reason_code,reason_id,details,
                         created_at,resolved_at,resolved_by) VALUES (%s,%s,%s,%s,%s,%s,%s,%s)""",
                         (uid("hold",f"{n}-{i}"),sid,code,uid("reason",code),Jsonb({"reason":reasons[code]}),
                          start,start+timedelta(seconds=10) if n>4 else None,user if n>4 else None))
