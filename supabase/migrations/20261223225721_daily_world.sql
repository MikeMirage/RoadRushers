-- Daily World beta (self-reported, separate from verified times). Depends on
-- server/cloud-beta/001.sql. All RPCs require an authenticated account.
-- today() => UTC YYYY-MM-DD. get_profile() => {scope,zones,share_replay}, private by default.
-- profile(scope_id,zones,share_replay=false) => true. For private/world send {}. For other scopes
-- send continent, selected level and (except continent) ISO2 country. EU
-- requires country for validation only. OSM keys are N/W/R + id.
-- Each supplied parent is another opted-in board. Location is self-declared.
-- submit(day_id,track_id,model,millis,laps_ms,replay=null) => class best improved.
-- ghosts(day_id,scope_id,class_id='all') returns only opted-in neighbors and
-- includes their times, even on local boards. Withdrawing deletes the traces.
-- board(day_id,scope_id,class_id='all',page_start=null) => top 50 plus own
-- neighborhood, or 50 rows from a zero-based offset. seq starts at 1 even
-- for tied ranks. total counts visible pilots. [] for unavailable groups. For
-- city, town and street, hide rival times and cars and rotate aliases by scope and day.

-- Natural Earth 5.1.1 and © OpenStreetMap contributors (ODbL).
-- https://www.openstreetmap.org/copyright · scripts/daily-world-zones.mjs
-- Accept only zones from the reviewed atlas. This checks hierarchy, not residence.
create table prl_private.daily_zones (
 level text not null,
 code text not null,
 parent text not null,
 primary key(level,code)
);
alter table prl_private.daily_zones enable row level security;
revoke all on prl_private.daily_zones from public,anon,authenticated;
insert into prl_private.daily_zones(level,code,parent) values
 ('country','ID','AS'),
 ('country','MY','AS'),
 ('country','CL','SA'),
 ('country','BO','SA'),
 ('country','PE','SA'),
 ('country','AR','SA'),
 ('country','CY','AS'),
 ('country','IN','AS'),
 ('country','CN','AS'),
 ('country','IL','AS'),
 ('country','PS','AS'),
 ('country','LB','AS'),
 ('country','ET','AF'),
 ('country','SS','AF'),
 ('country','SO','AF'),
 ('country','KE','AF'),
 ('country','MW','AF'),
 ('country','TZ','AF'),
 ('country','SY','AS'),
 ('country','FR','EU'),
 ('country','SR','SA'),
 ('country','GY','SA'),
 ('country','KR','AS'),
 ('country','KP','AS'),
 ('country','MA','AF'),
 ('country','EH','AF'),
 ('country','CR','NA'),
 ('country','NI','NA'),
 ('country','CG','AF'),
 ('country','CD','AF'),
 ('country','BT','AS'),
 ('country','UA','EU'),
 ('country','BY','EU'),
 ('country','NA','AF'),
 ('country','ZA','AF'),
 ('country','MF','NA'),
 ('country','SX','NA'),
 ('country','OM','AS'),
 ('country','UZ','AS'),
 ('country','KZ','AS'),
 ('country','TJ','AS'),
 ('country','LT','EU'),
 ('country','BR','SA'),
 ('country','UY','SA'),
 ('country','MN','AS'),
 ('country','RU','EU'),
 ('country','CZ','EU'),
 ('country','DE','EU'),
 ('country','EE','EU'),
 ('country','LV','EU'),
 ('country','NO','EU'),
 ('country','SE','EU'),
 ('country','FI','EU'),
 ('country','VN','AS'),
 ('country','KH','AS'),
 ('country','LU','EU'),
 ('country','AE','AS'),
 ('country','BE','EU'),
 ('country','GE','AS'),
 ('country','MK','EU'),
 ('country','AL','EU'),
 ('country','AZ','AS'),
 ('country','TR','AS'),
 ('country','ES','EU'),
 ('country','LA','AS'),
 ('country','KG','AS'),
 ('country','AM','AS'),
 ('country','DK','EU'),
 ('country','LY','AF'),
 ('country','TN','AF'),
 ('country','RO','EU'),
 ('country','HU','EU'),
 ('country','SK','EU'),
 ('country','PL','EU'),
 ('country','IE','EU'),
 ('country','GB','EU'),
 ('country','GR','EU'),
 ('country','ZM','AF'),
 ('country','SL','AF'),
 ('country','GN','AF'),
 ('country','LR','AF'),
 ('country','CF','AF'),
 ('country','SD','AF'),
 ('country','DJ','AF'),
 ('country','ER','AF'),
 ('country','AT','EU'),
 ('country','IQ','AS'),
 ('country','IT','EU'),
 ('country','CH','EU'),
 ('country','IR','AS'),
 ('country','NL','EU'),
 ('country','LI','EU'),
 ('country','CI','AF'),
 ('country','RS','EU'),
 ('country','ML','AF'),
 ('country','SN','AF'),
 ('country','NG','AF'),
 ('country','BJ','AF'),
 ('country','AO','AF'),
 ('country','HR','EU'),
 ('country','SI','EU'),
 ('country','QA','AS'),
 ('country','SA','AS'),
 ('country','BW','AF'),
 ('country','ZW','AF'),
 ('country','PK','AS'),
 ('country','BG','EU'),
 ('country','TH','AS'),
 ('country','SM','EU'),
 ('country','HT','NA'),
 ('country','DO','NA'),
 ('country','TD','AF'),
 ('country','KW','AS'),
 ('country','SV','NA'),
 ('country','GT','NA'),
 ('country','TL','AS'),
 ('country','BN','AS'),
 ('country','MC','EU'),
 ('country','DZ','AF'),
 ('country','MZ','AF'),
 ('country','SZ','AF'),
 ('country','BI','AF'),
 ('country','RW','AF'),
 ('country','MM','AS'),
 ('country','BD','AS'),
 ('country','AD','EU'),
 ('country','AF','AS'),
 ('country','ME','EU'),
 ('country','BA','EU'),
 ('country','UG','AF'),
 ('country','CU','NA'),
 ('country','HN','NA'),
 ('country','EC','SA'),
 ('country','CO','SA'),
 ('country','PY','SA'),
 ('country','PT','EU'),
 ('country','MD','EU'),
 ('country','TM','AS'),
 ('country','JO','AS'),
 ('country','NP','AS'),
 ('country','LS','AF'),
 ('country','CM','AF'),
 ('country','GA','AF'),
 ('country','NE','AF'),
 ('country','BF','AF'),
 ('country','TG','AF'),
 ('country','GH','AF'),
 ('country','GW','AF'),
 ('country','GI','EU'),
 ('country','US','NA'),
 ('country','CA','NA'),
 ('country','MX','NA'),
 ('country','BZ','NA'),
 ('country','PA','NA'),
 ('country','VE','SA'),
 ('country','PG','OC'),
 ('country','EG','AF'),
 ('country','YE','AS'),
 ('country','MR','AF'),
 ('country','GQ','AF'),
 ('country','GM','AF'),
 ('country','HK','AS'),
 ('country','VA','EU'),
 ('country','AQ','AN'),
 ('country','AU','OC'),
 ('country','GL','NA'),
 ('country','FJ','OC'),
 ('country','NZ','OC'),
 ('country','NC','OC'),
 ('country','MG','AF'),
 ('country','PH','AS'),
 ('country','LK','AS'),
 ('country','CW','NA'),
 ('country','AW','NA'),
 ('country','BS','NA'),
 ('country','TC','NA'),
 ('country','TW','AS'),
 ('country','JP','AS'),
 ('country','PM','NA'),
 ('country','IS','EU'),
 ('country','PN','OC'),
 ('country','PF','OC'),
 ('country','KI','OC'),
 ('country','MH','OC'),
 ('country','TT','NA'),
 ('country','GD','NA'),
 ('country','VC','NA'),
 ('country','BB','NA'),
 ('country','LC','NA'),
 ('country','DM','NA'),
 ('country','UM','NA'),
 ('country','MS','NA'),
 ('country','AG','NA'),
 ('country','KN','NA'),
 ('country','VI','NA'),
 ('country','BL','NA'),
 ('country','PR','NA'),
 ('country','AI','NA'),
 ('country','VG','NA'),
 ('country','JM','NA'),
 ('country','KY','NA'),
 ('country','BM','NA'),
 ('country','KM','AF'),
 ('country','ST','AF'),
 ('country','CV','AF'),
 ('country','MT','EU'),
 ('country','JE','EU'),
 ('country','GG','EU'),
 ('country','IM','EU'),
 ('country','AX','EU'),
 ('country','FO','EU'),
 ('country','SG','AS'),
 ('country','NF','OC'),
 ('country','CK','OC'),
 ('country','TO','OC'),
 ('country','WF','OC'),
 ('country','WS','OC'),
 ('country','SB','OC'),
 ('country','TV','OC'),
 ('country','NR','OC'),
 ('country','FM','OC'),
 ('country','FK','SA'),
 ('country','VU','OC'),
 ('country','NU','OC'),
 ('country','AS','OC'),
 ('country','PW','OC'),
 ('country','GU','OC'),
 ('country','MP','OC'),
 ('country','BH','AS'),
 ('country','MO','AS'),
 ('region','R348981','ES'),
 ('city','R340498','R348981'),
 ('town','N276169920','R340498'),
 ('city','R341321','R348981'),
 ('town','N25656302','R341321'),
 ('town','N265788818','R341321'),
 ('town','N289643197','R341321'),
 ('town','N291558314','R341321'),
 ('town','N365572715','R341321'),
 ('town','N372411318','R341321'),
 ('town','N372413298','R341321'),
 ('town','N372431438','R341321'),
 ('town','N372441685','R341321'),
 ('town','N742629409','R341321'),
 ('town','N742947604','R341321'),
 ('town','N746773643','R341321'),
 ('town','N795714344','R341321'),
 ('town','N3884023612','R341321'),
 ('town','N3944949822','R341321'),
 ('town','N4202976237','R341321'),
 ('town','N11067523502','R341321'),
 ('city','R342250','R348981'),
 ('town','N312633767','R342250'),
 ('town','N1308062665','R342250'),
 ('town','N1874306875','R342250'),
 ('city','R342251','R348981'),
 ('town','N252310959','R342251'),
 ('town','N253099345','R342251'),
 ('town','N319230753','R342251'),
 ('town','N357400987','R342251'),
 ('town','N654391962','R342251'),
 ('city','R342252','R348981'),
 ('town','N264895747','R342252'),
 ('town','N264895780','R342252'),
 ('town','N369714514','R342252'),
 ('town','N961635079','R342252'),
 ('city','R342253','R348981'),
 ('town','N307407576','R342253'),
 ('town','N335572997','R342253'),
 ('town','N4079566328','R342253'),
 ('city','R342254','R348981'),
 ('town','N1069657170','R342254'),
 ('town','N1070982831','R342254'),
 ('town','N1073240428','R342254'),
 ('town','N1075309056','R342254'),
 ('town','N1075497180','R342254'),
 ('town','N1076678977','R342254'),
 ('town','N9780280270','R342254'),
 ('town','N11961357251','R342254'),
 ('town','N11961391408','R342254'),
 ('town','N12180776469','R342254'),
 ('city','R342255','R348981'),
 ('town','N32727982','R342255'),
 ('town','N278543772','R342255'),
 ('town','N278543776','R342255'),
 ('town','N312633771','R342255'),
 ('town','N502605269','R342255'),
 ('town','N777276150','R342255'),
 ('town','N849877597','R342255'),
 ('town','N1857031922','R342255'),
 ('town','N1987247159','R342255'),
 ('town','N3774162394','R342255'),
 ('town','N5022226036','R342255'),
 ('city','R342256','R348981'),
 ('town','N251717463','R342256'),
 ('town','N275777535','R342256'),
 ('city','R342257','R348981'),
 ('town','N250737780','R342257'),
 ('town','N252135241','R342257'),
 ('town','N678837563','R342257'),
 ('city','R342258','R348981'),
 ('town','N593940278','R342258'),
 ('town','N601259066','R342258'),
 ('town','N2088250681','R342258'),
 ('town','N2487094876','R342258'),
 ('town','N2491245278','R342258'),
 ('town','N4841589591','R342258'),
 ('town','N5169041221','R342258'),
 ('town','N5169070148','R342258'),
 ('town','N5169108830','R342258'),
 ('town','N5169886242','R342258'),
 ('town','N5169907689','R342258'),
 ('town','N5170014951','R342258'),
 ('town','N9792599958','R342258'),
 ('town','N9797579038','R342258'),
 ('town','N11042819617','R342258'),
 ('town','N11909852516','R342258'),
 ('town','N11910508258','R342258'),
 ('town','N11917900400','R342258'),
 ('town','N11923023381','R342258'),
 ('town','N11923040241','R342258'),
 ('town','N12222533375','R342258'),
 ('town','N12236170515','R342258'),
 ('town','N12236170531','R342258'),
 ('town','N12253743713','R342258'),
 ('town','N12253743714','R342258'),
 ('town','N12253755105','R342258'),
 ('town','N12896763642','R342258'),
 ('city','R342597','R348981'),
 ('town','N26483383','R342597'),
 ('town','N35828560','R342597'),
 ('town','N564822534','R342597'),
 ('town','N715841425','R342597'),
 ('town','N822907036','R342597'),
 ('town','N3585283776','R342597'),
 ('town','N3585284257','R342597'),
 ('town','N3585284258','R342597'),
 ('town','N3585288216','R342597'),
 ('town','N3728296631','R342597'),
 ('town','N3728304571','R342597'),
 ('town','N4074631162','R342597'),
 ('town','N7776353244','R342597'),
 ('town','N7776353245','R342597'),
 ('town','N7776353246','R342597'),
 ('town','N7776353247','R342597'),
 ('city','R342598','R348981'),
 ('town','N252873508','R342598'),
 ('town','N4318828969','R342598'),
 ('city','R342599','R348981'),
 ('town','N26482361','R342599'),
 ('town','N26491566','R342599'),
 ('town','N275388888','R342599'),
 ('town','N735811596','R342599'),
 ('town','N777264974','R342599'),
 ('town','N1551907848','R342599'),
 ('town','N2025305486','R342599'),
 ('town','N2025305487','R342599'),
 ('town','N11069856332','R342599'),
 ('city','R342600','R348981'),
 ('town','N305592951','R342600'),
 ('city','R342601','R348981'),
 ('town','N319230757','R342601'),
 ('town','N877659590','R342601'),
 ('city','R342602','R348981'),
 ('town','N259836993','R342602'),
 ('town','N264894641','R342602'),
 ('town','N268941083','R342602'),
 ('town','N268941152','R342602'),
 ('town','N610194675','R342602'),
 ('town','N610194835','R342602'),
 ('town','N990176441','R342602'),
 ('town','N1080382280','R342602'),
 ('town','N1709261292','R342602'),
 ('town','N1729012275','R342602'),
 ('town','N3656210115','R342602'),
 ('town','N11069624310','R342602'),
 ('town','N11069624311','R342602'),
 ('town','N11069624315','R342602'),
 ('town','N12811190148','R342602'),
 ('city','R342603','R348981'),
 ('town','N197920286','R342603'),
 ('town','N240974549','R342603'),
 ('town','N2430461568','R342603'),
 ('city','R342605','R348981'),
 ('town','N26476588','R342605'),
 ('city','R342890','R348981'),
 ('town','N26481776','R342890'),
 ('city','R342914','R348981'),
 ('town','N294098938','R342914'),
 ('town','N624497665','R342914'),
 ('town','N11066736717','R342914'),
 ('city','R342915','R348981'),
 ('town','N25656129','R342915'),
 ('town','N972496450','R342915'),
 ('city','R342916','R348981'),
 ('town','N305587182','R342916'),
 ('city','R342917','R348981'),
 ('town','N253257146','R342917'),
 ('city','R342918','R348981'),
 ('town','N35346037','R342918'),
 ('town','N35346421','R342918'),
 ('town','N759326864','R342918'),
 ('town','N761543033','R342918'),
 ('town','N4160127092','R342918'),
 ('town','N4330707108','R342918'),
 ('town','N4499303445','R342918'),
 ('town','N10867767684','R342918'),
 ('city','R342919','R348981'),
 ('town','N26475934','R342919'),
 ('town','N35828559','R342919'),
 ('town','N272868878','R342919'),
 ('town','N308067986','R342919'),
 ('town','N10867767683','R342919'),
 ('city','R342920','R348981'),
 ('town','N254088516','R342920'),
 ('town','N963663888','R342920'),
 ('city','R342921','R348981'),
 ('town','N29402598','R342921'),
 ('town','N253262027','R342921'),
 ('town','N289451210','R342921'),
 ('town','N303622304','R342921'),
 ('town','N531285976','R342921'),
 ('town','N531285979','R342921'),
 ('town','N531285981','R342921'),
 ('town','N531285983','R342921'),
 ('town','N531413876','R342921'),
 ('town','N1242631427','R342921'),
 ('town','N2809851352','R342921'),
 ('town','N3133583381','R342921'),
 ('town','N3428601981','R342921'),
 ('town','N3606814011','R342921'),
 ('town','N3669822050','R342921'),
 ('town','N3722376508','R342921'),
 ('town','N3722388966','R342921'),
 ('town','N9403937228','R342921'),
 ('town','N11067482929','R342921'),
 ('city','R342922','R348981'),
 ('town','N253256404','R342922'),
 ('town','N253256545','R342922'),
 ('town','N1242622589','R342922'),
 ('town','N10251035388','R342922'),
 ('town','N10867767685','R342922'),
 ('town','N10867767686','R342922'),
 ('city','R342934','R348981'),
 ('town','N767255844','R342934'),
 ('city','R345708','R348981'),
 ('town','N26480876','R345708'),
 ('city','R345709','R348981'),
 ('town','N26737314','R345709'),
 ('town','N677766541','R345709'),
 ('town','N11066736722','R345709'),
 ('city','R346485','R348981'),
 ('town','N275390477','R346485'),
 ('town','N410453530','R346485'),
 ('town','N1839746883','R346485'),
 ('town','N2025305493','R346485'),
 ('town','N9002616545','R346485'),
 ('city','R346487','R348981'),
 ('town','N26486415','R346487'),
 ('city','R346488','R348981'),
 ('town','N26749604','R346488'),
 ('town','N308250518','R346488'),
 ('town','N624674984','R346488'),
 ('town','N972496449','R346488'),
 ('town','N1336519807','R346488'),
 ('town','N7220639694','R346488'),
 ('city','R346793','R348981'),
 ('town','N314186311','R346793'),
 ('town','N1456925803','R346793'),
 ('town','N1456925973','R346793'),
 ('town','N5006195595','R346793'),
 ('town','N5170071582','R346793'),
 ('town','N5170092106','R346793'),
 ('town','N9786989467','R346793'),
 ('town','N11042819616','R346793'),
 ('town','N11042819619','R346793'),
 ('town','N11042819621','R346793'),
 ('town','N11910508515','R346793'),
 ('town','N11910529109','R346793'),
 ('town','N11910529110','R346793'),
 ('town','N11914042318','R346793'),
 ('town','N11917549013','R346793'),
 ('town','N11917549063','R346793'),
 ('town','N12158490690','R346793'),
 ('city','R346802','R348981'),
 ('town','N1075503042','R346802'),
 ('town','N3114836103','R346802'),
 ('town','N4958506400','R346802'),
 ('town','N5153862907','R346802'),
 ('town','N5153891186','R346802'),
 ('town','N5153912984','R346802'),
 ('town','N11042308388','R346802'),
 ('town','N11042819611','R346802'),
 ('town','N11042819622','R346802'),
 ('town','N11042819623','R346802'),
 ('town','N11910454057','R346802'),
 ('town','N11910454059','R346802'),
 ('town','N11910499785','R346802'),
 ('town','N11910499786','R346802'),
 ('town','N11910499787','R346802'),
 ('town','N11910499788','R346802'),
 ('town','N11910516723','R346802'),
 ('town','N11910529102','R346802'),
 ('town','N11910529105','R346802'),
 ('town','N11910544271','R346802'),
 ('town','N11910548499','R346802'),
 ('town','N11912199648','R346802'),
 ('town','N11916177390','R346802'),
 ('town','N11916239392','R346802'),
 ('town','N11916239393','R346802'),
 ('town','N11916239394','R346802'),
 ('town','N11937382787','R346802'),
 ('town','N11942233769','R346802'),
 ('town','N11942233770','R346802'),
 ('town','N11942233771','R346802'),
 ('town','N11942233773','R346802'),
 ('town','N11942233774','R346802'),
 ('town','N11942233775','R346802'),
 ('city','R346803','R348981'),
 ('town','N26486189','R346803'),
 ('city','R347246','R348981'),
 ('town','N26475225','R347246'),
 ('town','N278543775','R347246'),
 ('town','N312636682','R347246'),
 ('town','N312636834','R347246'),
 ('town','N335577858','R347246'),
 ('town','N1242632811','R347246'),
 ('town','N2025305496','R347246'),
 ('town','N2025305502','R347246'),
 ('town','N4221549776','R347246'),
 ('town','N6465568225','R347246'),
 ('town','N11069779443','R347246'),
 ('city','R347247','R348981'),
 ('town','N307849960','R347247'),
 ('town','N4074626364','R347247'),
 ('city','R347248','R348981'),
 ('town','N685495024','R347248'),
 ('city','R347249','R348981'),
 ('town','N308207026','R347249'),
 ('city','R347250','R348981'),
 ('town','N26486417','R347250'),
 ('city','R347251','R348981'),
 ('town','N26764261','R347251'),
 ('city','R347253','R348981'),
 ('town','N4195895873','R347253'),
 ('city','R347546','R348981'),
 ('town','N265786517','R347546'),
 ('town','N678587584','R347546'),
 ('city','R347547','R348981'),
 ('town','N252314074','R347547'),
 ('town','N1242638386','R347547'),
 ('city','R347548','R348981'),
 ('town','N26490532','R347548'),
 ('city','R347549','R348981'),
 ('town','N30417673','R347549'),
 ('town','N197909754','R347549'),
 ('town','N660483281','R347549'),
 ('town','N1122236006','R347549'),
 ('town','N1165171508','R347549'),
 ('town','N9207746656','R347549'),
 ('town','N11054973846','R347549'),
 ('city','R347550','R348981'),
 ('town','N26483510','R347550'),
 ('town','N26483890','R347550'),
 ('town','N305587968','R347550'),
 ('city','R347551','R348981'),
 ('town','N253262064','R347551'),
 ('town','N253262105','R347551'),
 ('town','N289490249','R347551'),
 ('town','N303936223','R347551'),
 ('town','N531320192','R347551'),
 ('town','N3065596352','R347551'),
 ('city','R347552','R348981'),
 ('town','N35345420','R347552'),
 ('town','N2892175957','R347552'),
 ('town','N2892178602','R347552'),
 ('town','N11069856343','R347552'),
 ('city','R347553','R348981'),
 ('town','N352801909','R347553'),
 ('town','N355714889','R347553'),
 ('town','N4095676187','R347553'),
 ('city','R347624','R348981'),
 ('town','N252314034','R347624'),
 ('city','R347625','R348981'),
 ('town','N26492287','R347625'),
 ('town','N26492784','R347625'),
 ('town','N1059517567','R347625'),
 ('city','R347634','R348981'),
 ('town','N26497504','R347634'),
 ('town','N274061533','R347634'),
 ('town','N274070168','R347634'),
 ('town','N275811124','R347634'),
 ('town','N1242611426','R347634'),
 ('town','N5832849267','R347634'),
 ('town','N8446663677','R347634'),
 ('town','N8446663754','R347634'),
 ('city','R347644','R348981'),
 ('town','N30417672','R347644'),
 ('town','N142778723','R347644'),
 ('town','N302367617','R347644'),
 ('city','R347645','R348981'),
 ('town','N26476151','R347645'),
 ('city','R1809101','R348981'),
 ('town','N393763019','R1809101'),
 ('town','N479486431','R1809101'),
 ('city','R1809102','R348981'),
 ('town','N272592937','R1809102'),
 ('town','N272593808','R1809102'),
 ('town','N386003254','R1809102'),
 ('town','N386605832','R1809102'),
 ('town','N482738041','R1809102'),
 ('town','N1474089847','R1809102'),
 ('town','N5611505960','R1809102'),
 ('town','N5620400187','R1809102'),
 ('town','N5709170877','R1809102'),
 ('town','N5870603633','R1809102'),
 ('town','N13122140077','R1809102'),
 ('city','R1809104','R348981'),
 ('town','N278906425','R1809104'),
 ('town','N514943903','R1809104'),
 ('town','N1288292156','R1809104'),
 ('town','N1288292591','R1809104'),
 ('town','N1824400217','R1809104'),
 ('town','N5709240590','R1809104'),
 ('town','N6394422003','R1809104'),
 ('town','N6394430233','R1809104'),
 ('town','N6394448842','R1809104'),
 ('town','N11049206204','R1809104'),
 ('town','N11049245306','R1809104'),
 ('town','N11049245307','R1809104'),
 ('city','R1809108','R348981'),
 ('town','N386589599','R1809108'),
 ('town','N525353199','R1809108'),
 ('town','N960167798','R1809108'),
 ('town','N1260789989','R1809108'),
 ('town','N5453813819','R1809108'),
 ('city','R1809111','R348981'),
 ('town','N38902580','R1809111'),
 ('town','N453033604','R1809111'),
 ('city','R1809113','R348981'),
 ('town','N283063885','R1809113'),
 ('town','N386605745','R1809113'),
 ('town','N1474506876','R1809113'),
 ('town','N2671125858','R1809113'),
 ('town','N5543219326','R1809113'),
 ('town','N5543219327','R1809113'),
 ('city','R1809115','R348981'),
 ('town','N272593633','R1809115'),
 ('town','N272593809','R1809115'),
 ('town','N272594097','R1809115'),
 ('town','N272594117','R1809115'),
 ('town','N1337624749','R1809115'),
 ('city','R1809121','R348981'),
 ('town','N313470120','R1809121'),
 ('town','N386003206','R1809121'),
 ('town','N386027789','R1809121'),
 ('town','N386027861','R1809121'),
 ('town','N386093851','R1809121'),
 ('town','N482745308','R1809121'),
 ('town','N482752996','R1809121'),
 ('town','N3415938082','R1809121'),
 ('town','N4954410194','R1809121'),
 ('town','N5445313015','R1809121'),
 ('town','N5445331109','R1809121'),
 ('town','N5445331110','R1809121'),
 ('town','N5445336629','R1809121'),
 ('city','R2181768','R348981'),
 ('town','N279398899','R2181768'),
 ('town','N279398906','R2181768'),
 ('town','N283457932','R2181768'),
 ('town','N283457933','R2181768'),
 ('town','N283457934','R2181768'),
 ('town','N2747987189','R2181768'),
 ('town','N3614829400','R2181768'),
 ('town','N11041818036','R2181768'),
 ('town','N12326896375','R2181768'),
 ('town','N12326896378','R2181768'),
 ('town','N12327378769','R2181768'),
 ('town','N12331230224','R2181768'),
 ('town','N12334192468','R2181768'),
 ('town','N12334558719','R2181768'),
 ('town','N12803921579','R2181768'),
 ('street','W4225841','N142778723'),
 ('street','W4237537','N142778723'),
 ('street','W11402866','N142778723'),
 ('street','W14515954','N142778723'),
 ('street','W14519858','N142778723'),
 ('street','W23305925','N142778723'),
 ('street','W23305926','N142778723'),
 ('street','W26374781','N142778723'),
 ('street','W27445477','N142778723'),
 ('street','W27544411','N142778723'),
 ('street','W29016753','N142778723'),
 ('street','W32134695','N142778723'),
 ('street','W32134696','N142778723'),
 ('street','W33168096','N142778723'),
 ('street','W38532405','N142778723'),
 ('street','W42026578','N142778723'),
 ('street','W50894046','N142778723'),
 ('street','W50894048','N142778723'),
 ('street','W50894051','N142778723'),
 ('street','W50894052','N142778723'),
 ('street','W50894053','N142778723'),
 ('street','W50894056','N142778723'),
 ('street','W50894057','N142778723'),
 ('street','W50894059','N142778723'),
 ('street','W50894060','N142778723'),
 ('street','W50894061','N142778723'),
 ('street','W50894065','N142778723'),
 ('street','W50894066','N142778723'),
 ('street','W50894067','N142778723'),
 ('street','W50894068','N142778723'),
 ('street','W50894072','N142778723'),
 ('street','W50894075','N142778723'),
 ('street','W50894076','N142778723'),
 ('street','W50894078','N142778723'),
 ('street','W50894079','N142778723'),
 ('street','W50894082','N142778723'),
 ('street','W50894084','N142778723'),
 ('street','W50894085','N142778723'),
 ('street','W50894086','N142778723'),
 ('street','W50894087','N142778723'),
 ('street','W50894088','N142778723'),
 ('street','W51411519','N142778723'),
 ('street','W51411521','N142778723'),
 ('street','W51411529','N142778723'),
 ('street','W51411534','N142778723'),
 ('street','W61492565','N142778723'),
 ('street','W77489359','N142778723'),
 ('street','W77489360','N142778723'),
 ('street','W77489364','N142778723'),
 ('street','W77693793','N142778723'),
 ('street','W80009290','N142778723'),
 ('street','W81946174','N142778723'),
 ('street','W81946175','N142778723'),
 ('street','W81946178','N142778723'),
 ('street','W81946179','N142778723'),
 ('street','W82210895','N142778723'),
 ('street','W82567473','N142778723'),
 ('street','W82567476','N142778723'),
 ('street','W96421347','N142778723'),
 ('street','W99613540','N142778723'),
 ('street','W100270678','N142778723'),
 ('street','W100270686','N142778723'),
 ('street','W100270688','N142778723'),
 ('street','W100270689','N142778723'),
 ('street','W100270721','N142778723'),
 ('street','W100270723','N142778723'),
 ('street','W100274450','N142778723'),
 ('street','W100274457','N142778723'),
 ('street','W100274463','N142778723'),
 ('street','W100274967','N142778723'),
 ('street','W100276148','N142778723'),
 ('street','W100276149','N142778723'),
 ('street','W100276154','N142778723'),
 ('street','W100278894','N142778723'),
 ('street','W100278897','N142778723'),
 ('street','W100278898','N142778723'),
 ('street','W100278904','N142778723'),
 ('street','W100278906','N142778723'),
 ('street','W100278908','N142778723'),
 ('street','W100278913','N142778723'),
 ('street','W100278914','N142778723'),
 ('street','W100616475','N142778723'),
 ('street','W100616637','N142778723'),
 ('street','W100616923','N142778723'),
 ('street','W100617131','N142778723'),
 ('street','W100618465','N142778723'),
 ('street','W100618466','N142778723'),
 ('street','W100619555','N142778723'),
 ('street','W100621087','N142778723'),
 ('street','W100626920','N142778723'),
 ('street','W100640434','N142778723'),
 ('street','W100640635','N142778723'),
 ('street','W102274805','N142778723'),
 ('street','W102274809','N142778723'),
 ('street','W102277018','N142778723'),
 ('street','W102277023','N142778723'),
 ('street','W102277024','N142778723'),
 ('street','W102279854','N142778723'),
 ('street','W103789426','N142778723'),
 ('street','W142813949','N142778723'),
 ('street','W142960156','N142778723'),
 ('street','W143714138','N142778723'),
 ('street','W143714139','N142778723'),
 ('street','W143714140','N142778723'),
 ('street','W143714146','N142778723'),
 ('street','W143722036','N142778723'),
 ('street','W143722037','N142778723'),
 ('street','W143750267','N142778723'),
 ('street','W152065360','N142778723'),
 ('street','W152065362','N142778723'),
 ('street','W199101016','N142778723'),
 ('street','W245182881','N142778723'),
 ('street','W270315438','N142778723'),
 ('street','W462866865','N142778723'),
 ('street','W462989376','N142778723'),
 ('street','W464640268','N142778723'),
 ('street','W529270737','N142778723'),
 ('street','W550852419','N142778723'),
 ('street','W1434339223','N142778723');

create table prl_private.daily_profiles (
 account uuid primary key references prl_private.pilots(account) on delete cascade,
 visibility text not null default 'private' check(visibility in
  ('private','world','continent','eu','country','region','city','town','street')),
 areas jsonb not null default '{}',
 share_replay boolean not null default false,
 last_zone_change date
);
-- Fixed vehicle classes for this edition (VEHICLES.id -> garageClass).
create table prl_private.daily_cars (
 car text primary key,
 category text not null check(category in ('Standard','Sports','Offroad','Supersports'))
);
insert into prl_private.daily_cars(car,category) values
 ('coda','Offroad'),
 ('apex','Sports'),
 ('velo','Sports'),
 ('c7-sport','Sports'),
 ('bambino','Sports'),
 ('borough','Standard'),
 ('kafer','Standard'),
 ('sovereign','Supersports'),
 ('gullwing','Sports'),
 ('deuce','Standard'),
 ('mustang','Standard'),
 ('charger','Standard'),
 ('viper','Supersports'),
 ('hakone','Sports'),
 ('aichi','Sports'),
 ('rotor','Sports'),
 ('midori','Sports'),
 ('hachiro','Standard'),
 ('fairwind','Sports'),
 ('boxer','Supersports'),
 ('delta','Sports'),
 ('stratos','Sports'),
 ('turbine','Sports'),
 ('neun','Sports'),
 ('rosso','Supersports'),
 ('cuneo','Supersports'),
 ('miura','Supersports'),
 ('testa','Supersports'),
 ('woking','Supersports'),
 ('molsheim','Supersports'),
 ('modena','Supersports'),
 ('enduro','Supersports'),
 ('volt','Supersports'),
 ('willy','Offroad'),
 ('trailmaster','Offroad'),
 ('gelande','Offroad'),
 ('dune','Offroad'),
 ('superbird','Standard'),
 ('tridente','Supersports'),
 ('p1','Supersports'),
 ('spyder','Supersports'),
 ('zen','Supersports'),
 ('alsace16','Supersports'),
 ('zeta-c','Supersports'),
 ('iska','Supersports'),
 ('serpe','Supersports'),
 ('stern-a','Sports'),
 ('gulf-gt','Standard'),
 ('b95','Standard'),
 ('suzuka','Sports'),
 ('ingol','Sports'),
 ('fuji','Sports'),
 ('azur','Sports'),
 ('vantor','Sports'),
 ('munich','Sports'),
 ('crown','Sports'),
 ('boxer-s','Sports'),
 ('fiera','Sports'),
 ('stelva','Offroad'),
 ('ursa-sv','Offroad'),
 ('cayen','Offroad'),
 ('ranger-sv','Offroad'),
 ('silber-300','Sports'),
 ('sovereign-e','Sports'),
 ('speed56','Standard'),
 ('belle-57','Standard'),
 ('siete','Sports'),
 ('yang','Supersports'),
 ('neyo','Supersports'),
 ('cyber','Sports'),
 ('paris-2','Standard'),
 ('burbuja','Standard'),
 ('montane-110','Sports'),
 ('d21','Standard'),
 ('rocoso','Sports'),
 ('fenix77','Sports'),
 ('stinger63','Sports'),
 ('tempesta','Sports'),
 ('boreal22','Sports'),
 ('selene4','Sports'),
 ('ingol-s','Sports'),
 ('lago37','Sports'),
 ('kaze240','Sports'),
 ('sakura-na','Sports'),
 ('hako71','Sports'),
 ('sen-2','Sports'),
 ('ingol-q','Offroad'),
 ('sangue','Offroad'),
 ('stern-63','Offroad'),
 ('levanto','Offroad'),
 ('jade-y','Offroad'),
 ('zeta-7x','Offroad'),
 ('neyo-el','Offroad'),
 ('avatar-11','Offroad'),
 ('flecha88','Supersports'),
 ('corsa04','Supersports'),
 ('kurz17','Supersports'),
 ('marano49','Supersports'),
 ('prisma74','Supersports'),
 ('onix-h','Supersports');

create table prl_private.daily_world (
 race_day date,
 account uuid references prl_private.daily_profiles(account) on delete cascade,
 category text,
 car text not null references prl_private.daily_cars(car),
 ms integer not null check(ms between 1000 and 86400000),
 achieved timestamptz not null default statement_timestamp(),
 alias_seed uuid not null default gen_random_uuid(),
 replay jsonb,
 primary key (race_day,account,category)
);
create index daily_world_pilot on prl_private.daily_world(account);
create index daily_world_class on prl_private.daily_world(race_day,category,ms);
create table prl_private.daily_alerts (
 account uuid references prl_private.daily_profiles(account) on delete cascade,
 race_day date,
 scope text,
 category text,
 primary key(account,race_day,scope,category)
);
alter table prl_private.daily_profiles enable row level security;
alter table prl_private.daily_world enable row level security;
alter table prl_private.daily_cars enable row level security;
alter table prl_private.daily_alerts enable row level security;
revoke all on prl_private.daily_profiles,prl_private.daily_world,prl_private.daily_cars,
 prl_private.daily_alerts from public,anon,authenticated;

-- Live world podium maintained in the same transaction as the standings.
-- Once the UTC date rolls over no RPC writes that day's receipts again.
-- They carry no profile data. Deleting a pilot removes only their own receipts.
create table prl_private.daily_prizes (
 race_day date,
 account uuid references prl_private.daily_profiles(account) on delete cascade,
 category text not null,
 ms integer not null,
 car text not null,
 primary key(race_day,account)
);
create index daily_prizes_owner on prl_private.daily_prizes(account,race_day);
alter table prl_private.daily_prizes enable row level security;
revoke all on prl_private.daily_prizes from public,anon,authenticated;

create function prl_private.daily_podium()
returns void language plpgsql security invoker set search_path='' as $$
declare today date:=(statement_timestamp() at time zone 'UTC')::date;
begin
 -- A caller queued across midnight must retry rather than changing a closed day.
 if today<>(clock_timestamp() at time zone 'UTC')::date then raise exception 'invalid_daily_challenge'; end if;
 delete from prl_private.daily_prizes where race_day=today;
 insert into prl_private.daily_prizes(race_day,account,category,ms,car)
 with eligible as (
   select b.*,min(b.ms) over() world_best,min(b.ms) over(partition by b.category) class_best
   from prl_private.daily_world b join prl_private.daily_profiles p using(account)
   where b.race_day=today and p.visibility<>'private'
 )
 select distinct on (account) today,account,case when ms=world_best then 'all' else category end,ms,car
 from eligible where ms=class_best
 order by account,ms,achieved,category;
end $$;
revoke all on function prl_private.daily_podium() from public,anon,authenticated;

-- A deleted leader can be replaced only while the challenge is still open.
create function prl_private.daily_departure()
returns trigger language plpgsql security definer set search_path='' as $$
declare today date:=(statement_timestamp() at time zone 'UTC')::date;
begin
 perform pg_advisory_xact_lock(174923,today-date '2026-12-23');
 perform prl_private.daily_podium();
 return null;
end $$;
revoke all on function prl_private.daily_departure() from public,anon,authenticated;
create trigger daily_departure after delete on prl_private.daily_profiles
 for each statement execute function prl_private.daily_departure();

create function public.prl_daily_now()
returns bigint language sql stable security invoker set search_path='' as $$
 select floor(extract(epoch from statement_timestamp())*1000)::bigint where auth.uid() is not null
$$;

-- Wait for any last-second submissions before returning recoverable receipts.
-- Reading twice returns the same prize. Clients credit at most once per account/day.
create function prl_private.daily_prizes()
returns table(day text,category text,ms integer,car text)
language plpgsql security definer set search_path='' as $$
declare today date:=(statement_timestamp() at time zone 'UTC')::date;
begin
 if auth.uid() is null then raise insufficient_privilege; end if;
 perform pg_advisory_xact_lock_shared(174923,today-1-date '2026-12-23');
 return query
 select to_char(p.race_day,'YYYY-MM-DD'),p.category,p.ms,p.car
 from prl_private.daily_prizes p where p.account=auth.uid() and p.race_day<today
 order by p.race_day;
end $$;

create function public.prl_daily_prizes()
returns table(day text,category text,ms integer,car text)
language sql security invoker set search_path='' as $$
 select * from prl_private.daily_prizes()
$$;

-- The country is required for EU membership checks but need not be shared.
create function prl_private.daily_groups(visibility text,areas jsonb)
returns jsonb language sql immutable security invoker set search_path='' as $$
 select case visibility when 'private' then '{}'::jsonb
   when 'eu' then areas-'country'||'{"world":"world"}'::jsonb
   else areas||'{"world":"world"}'::jsonb end
$$;

-- Before changing an entry, compare the incoming lap with *all* former P1s.
-- One pilot counts once per group, even when racing several classes.
create function prl_private.daily_displaced(today date,uid uuid,groups_in jsonb,division text,lap integer)
returns void language sql security invoker set search_path='' as $$
 with entries as (
   select b.account,k.category,min(b.ms) ms
   from prl_private.daily_world b
   cross join lateral (values('all'),(b.category)) k(category)
   where b.race_day=today and k.category in ('all',division)
   group by b.account,k.category
 ), standings as (
   select e.account,g.key as scope,e.category,e.ms,
     min(e.ms) over w leader,count(*) over w participants
   from entries e join prl_private.daily_profiles a using(account)
   join jsonb_each_text(groups_in) g on prl_private.daily_groups(a.visibility,a.areas)->>g.key=g.value
   window w as (partition by g.key,e.category)
 )
 insert into prl_private.daily_alerts(account,race_day,scope,category)
 select account,today,scope,category from standings
 where account<>uid and ms=leader and lap<leader
   and (scope not in ('city','town','street') or participants>=5)
 on conflict do nothing
$$;
revoke all on function prl_private.daily_groups(text,jsonb),
 prl_private.daily_displaced(date,uuid,jsonb,text,integer) from public,anon,authenticated;

create function public.prl_daily_today()
returns text language sql stable security invoker set search_path='' as $$
 select to_char(statement_timestamp() at time zone 'UTC','YYYY-MM-DD') where auth.uid() is not null
$$;

create function prl_private.daily_get_profile()
returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce((select jsonb_build_object('scope',visibility,'zones',areas,'share_replay',share_replay)
   from prl_private.daily_profiles where account=auth.uid()),'{"scope":"private","zones":{},"share_replay":false}'::jsonb)
 where auth.uid() is not null
$$;

create function prl_private.daily_profile(scope_id text,zones jsonb,share_replay boolean default false)
returns boolean language plpgsql security definer set search_path='' as $$
declare
 uid uuid:=auth.uid();
 today date:=(statement_timestamp() at time zone 'UTC')::date;
 allowed text[]:=array['continent','eu','country','region','city','town','street'];
 next_change date;
 sharing boolean:=scope_id<>'private' and coalesce(share_replay,false);
 previous prl_private.daily_profiles;
 existing record;
begin
 if uid is null then raise insufficient_privilege; end if;
 if scope_id is null or jsonb_typeof(zones) is distinct from 'object' or octet_length(zones::text)>512
 then raise exception 'invalid_daily_profile'; end if;
 if scope_id in ('private','world') then
   if zones<>'{}' then raise exception 'unexpected_zones'; end if;
 else
   if not scope_id=any(allowed) or not zones ?& array['continent',scope_id]
      or (scope_id='continent' and zones ?| array['country','eu'])
      or (scope_id<>'continent' and not zones ? 'country')
      or zones->>'country' !~ '^[A-Z]{2}$'
      or zones->>'continent' not in ('EU','AS','NA','SA','AF','OC','AN')
      or (zones ? 'eu' and (zones->>'eu'<>'EU' or zones->>'country' not in
       ('AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT',
        'LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE')))
      or exists(
        select from jsonb_each_text(zones) z
        left join prl_private.daily_zones a on a.level=z.key and a.code=z.value
        where z.key in ('country','region','city','town','street') and (
          a.code is null or a.parent is distinct from case z.key
            when 'country' then zones->>'continent'
            when 'region' then zones->>'country'
            when 'city' then zones->>'region'
            -- Along the coast a town fix may be clearer than the boundary.
            when 'town' then coalesce(zones->>'city',case when z.value='N142778723'
              and zones->>'region'='R348981' then 'R347644' end)
            when 'street' then zones->>'town' end))
      or exists(select from jsonb_each(zones) z where jsonb_typeof(z.value)<>'string'
        or not z.key=any(allowed)
        or (z.key in ('region','city','town','street') and
           (array_position(allowed,z.key)>array_position(allowed,scope_id)
             or zones->>z.key !~ '^[NWR][1-9][0-9]{0,11}$')))
   then raise exception 'invalid_daily_zones'; end if;
 end if;

 -- Serialize profile changes and submissions. Withdrawing all zones is always
 -- allowed and leaves only the date of the last choice to prevent zone hopping.
 perform pg_advisory_xact_lock(174923,today-date '2026-12-23');
 insert into prl_private.daily_profiles(account) values(uid) on conflict do nothing;
 select * into previous from prl_private.daily_profiles where account=uid for update;
 next_change:=previous.last_zone_change;
 if previous.areas<>zones and zones<>'{}' then
   if next_change=today then raise exception 'daily_zone_locked'; end if;
   next_change:=today;
 end if;
 if previous.areas<>zones or previous.visibility<>scope_id then
   delete from prl_private.daily_alerts where account=uid and (scope_id='private' or scope<>'world');
   -- Joining an additional group with an existing lap can also displace its P1.
   if scope_id<>'private' then
     for existing in select category,ms from prl_private.daily_world where race_day=today and account=uid loop
       perform prl_private.daily_displaced(today,uid,prl_private.daily_groups(scope_id,zones),
                                          existing.category,existing.ms);
     end loop;
   end if;
 end if;
 if not sharing then
   update prl_private.daily_world set replay=null where account=uid and replay is not null;
 end if;
 update prl_private.daily_profiles set visibility=scope_id,areas=zones,last_zone_change=next_change,
   share_replay=sharing
 where account=uid;
 if (previous.visibility='private')<>(scope_id='private') and exists(
   select from prl_private.daily_world where race_day=today and account=uid)
 then perform prl_private.daily_podium(); end if;
 return true;
end $$;

-- Game-space samples only. No metadata, player coordinates or model supplied here.
create function prl_private.daily_replay_valid(samples jsonb,millis integer)
returns boolean language plpgsql immutable strict security invoker set search_path='' as $$
declare
 frame jsonb;
 prev integer:=-1;
 t integer;
begin
 if jsonb_typeof(samples)<>'array' then return false; end if;
 if jsonb_array_length(samples) not between 2 and 1800 or octet_length(samples::text)>144000
 then return false; end if;
 for frame in select value from jsonb_array_elements(samples) loop
   if jsonb_typeof(frame)<>'array' then return false; end if;
   if jsonb_array_length(frame)<>7 then return false; end if;
   if exists(select from jsonb_array_elements(frame) with ordinality as f(v,i)
             where v::text !~ '^-?(0|[1-9][0-9]{0,7})$'
               or (i between 2 and 4 and (v<'-10000000'::jsonb or v>'10000000'::jsonb))
               or (i between 5 and 7 and (v<'-100000'::jsonb or v>'100000'::jsonb)))
   then return false; end if;
   t:=(frame->>0)::integer;
   if (prev=-1 and t<>0) or t<=prev or t>millis then return false; end if;
   prev:=t;
 end loop;
 return prev=millis;
end $$;
revoke all on function prl_private.daily_replay_valid(jsonb,integer) from public,anon,authenticated;

create function prl_private.daily_submit(day_id text,track_id text,model text,millis integer,laps_ms jsonb,replay jsonb default null)
returns boolean language plpgsql security definer set search_path='' as $$
declare
 uid uuid:=auth.uid();
 today date:=(statement_timestamp() at time zone 'UTC')::date;
 tracks text[]:=array['world-sahara','norway-eight','sweden-mill','brasil-lama'];
 division text;
 groups_in jsonb;
 sharing boolean;
begin
 if uid is null then raise insufficient_privilege; end if;
 select category into division from prl_private.daily_cars where car=model;
 if division is null or day_id is distinct from to_char(today,'YYYY-MM-DD')
    or track_id is distinct from tracks[1+((today-date '2026-12-23')%4+4)%4]
 then raise exception 'invalid_daily_challenge'; end if;
 if jsonb_typeof(laps_ms) is distinct from 'array' or millis is null or octet_length(laps_ms::text)>80
 then raise exception 'invalid_daily_laps'; end if;
 if jsonb_array_length(laps_ms)<>3 or exists(
    select from jsonb_array_elements(laps_ms) v
    where v<>'null'::jsonb and (jsonb_typeof(v)<>'number' or v::text !~ '^[1-9][0-9]{3,7}$'
      or v>'86400000'::jsonb))
 then raise exception 'invalid_daily_laps'; end if;
 if millis is distinct from (select min(value::integer) from jsonb_array_elements_text(laps_ms))
 then raise exception 'invalid_daily_laps'; end if;

 if replay is not null and not prl_private.daily_replay_valid(replay,millis)
 then raise exception 'invalid_daily_replay'; end if;

 -- Serialize overlapping podium changes, including participation changes.
 perform pg_advisory_xact_lock(174923,today-date '2026-12-23');
 select prl_private.daily_groups(visibility,areas),share_replay into groups_in,sharing
 from prl_private.daily_profiles where account=uid and visibility<>'private' for update;
 if not found then raise exception 'daily_opt_in_required'; end if;
 if replay is not null and not sharing then raise exception 'daily_replay_opt_in_required'; end if;
 if exists(select from prl_private.daily_world where race_day=today and account=uid
           and category=division and ms<=millis) then return false; end if;
 perform prl_private.daily_displaced(today,uid,groups_in,division,millis);
 update prl_private.daily_world b set replay=null
 where b.account=uid and b.race_day<today and b.replay is not null;
 insert into prl_private.daily_world as old(race_day,account,category,car,ms,replay)
 values(today,uid,division,model,millis,replay)
 on conflict(race_day,account,category) do update
 set ms=excluded.ms,car=excluded.car,achieved=excluded.achieved,replay=excluded.replay
 where excluded.ms<old.ms;
 if not found then return false; end if;
 perform prl_private.daily_podium();
 return true;
end $$;

-- Compute positions before applying pagination, replay availability or consent.
-- This internal result contains account IDs and is never granted to clients.
create function prl_private.daily_ranking(day_id text,scope_id text,class_id text)
returns table(account uuid,pos bigint,seq bigint,participants bigint,own boolean,
              car text,category text,ms integer,country text,alias_seed uuid)
language sql stable security invoker set search_path='' as $$
 with viewer as (
   select account,prl_private.daily_groups(visibility,areas)->scope_id area
   from prl_private.daily_profiles where account=auth.uid() and day_id=public.prl_daily_today()
 ), best as (
   select distinct on (b.account) b.account,b.car,b.category,b.ms,b.achieved,b.alias_seed,
     b.account=v.account own,prl_private.daily_groups(a.visibility,a.areas)->>'country' as country
   from prl_private.daily_world b join prl_private.daily_profiles a using(account)
   cross join viewer v
   where b.race_day=(statement_timestamp() at time zone 'UTC')::date
     and (class_id='all' or b.category=class_id)
     and prl_private.daily_groups(a.visibility,a.areas)->scope_id=v.area
   order by b.account,b.ms,b.achieved,b.category
 ), ranks as (
   select b.*,rank() over(order by b.ms) pos,
     row_number() over(order by b.ms,b.achieved,b.account) seq,count(*) over() participants
   from best b
 )
 select r.account,r.pos,r.seq,r.participants,r.own,r.car,r.category,r.ms,r.country,r.alias_seed
 from ranks r where scope_id not in ('city','town','street') or r.participants>=5
$$;
revoke all on function prl_private.daily_ranking(text,text,text) from public,anon,authenticated;

create function prl_private.daily_board(day_id text,scope_id text,class_id text default 'all',page_start integer default null)
returns table(place bigint,nickname text,car text,category text,ms integer,mine boolean,country text,seq bigint,total bigint)
language sql stable security definer set search_path='' as $$
 with ranks as (
   select b.*,b.own or scope_id not in ('city','town','street') as details
   from prl_private.daily_ranking(day_id,scope_id,class_id) b
 )
 select r.pos,case when scope_id in ('city','town','street') then
     'Piloto ' || upper(left(md5(r.alias_seed::text||scope_id||class_id),8)) else p.nickname end,
   case when details then r.car end,case when details or class_id<>'all' then r.category end,
   case when details then r.ms end,own,case when details then r.country end,r.seq,r.participants
 from ranks r join prl_private.pilots p using(account)
 where case when page_start is null then
     r.seq<=50 or r.seq between (select seq-4 from ranks where own) and (select seq+3 from ranks where own)
   else page_start>=0 and r.seq>page_start and r.seq<=page_start::bigint+50 end
 order by r.seq
$$;

create function prl_private.daily_ghosts(day_id text,scope_id text,class_id text default 'all')
returns table(place bigint,delta integer,ms integer,replay jsonb)
language sql stable security definer set search_path='' as $$
 with ranks as (
   select * from prl_private.daily_ranking(day_id,scope_id,class_id)
 ), neighbors as (
   select r.*,r.seq-coalesce((select seq from ranks where own),r.participants+1) distance
   from ranks r where not r.own
 )
 select n.pos,n.distance::integer,n.ms,b.replay
 from neighbors n join prl_private.daily_profiles a using(account)
 join prl_private.daily_world b using(account,category)
 where n.distance in (-2,-1,1,2) and b.race_day=(statement_timestamp() at time zone 'UTC')::date
   and b.replay is not null and a.share_replay
   and exists(select from prl_private.daily_profiles where account=auth.uid() and share_replay)
 order by n.seq
$$;

-- Non-destructive read for this UTC challenge. Recheck access and group size
-- after withdrawals. An alert ceases to be relevant once the pilot is P1 again.
create function prl_private.daily_alerts()
returns table(day text,scope text,category text)
language sql stable security definer set search_path='' as $$
 select to_char(a.race_day,'YYYY-MM-DD'),a.scope,a.category
 from prl_private.daily_alerts a
 where a.account=auth.uid() and a.race_day=(statement_timestamp() at time zone 'UTC')::date
   and exists(select from prl_private.daily_board(public.prl_daily_today(),a.scope,a.category)
              where mine and place>1)
 order by a.scope,a.category
$$;

create function public.prl_daily_get_profile()
returns jsonb language sql stable security invoker set search_path='' as $$
 select prl_private.daily_get_profile()
$$;
create function public.prl_daily_profile(scope_id text,zones jsonb,share_replay boolean default false)
returns boolean language sql security invoker set search_path='' as $$
 select prl_private.daily_profile(scope_id,zones,share_replay)
$$;
create function public.prl_daily_submit(day_id text,track_id text,model text,millis integer,laps_ms jsonb,replay jsonb default null)
returns boolean language sql security invoker set search_path='' as $$
 select prl_private.daily_submit(day_id,track_id,model,millis,laps_ms,replay)
$$;
create function public.prl_daily_board(day_id text,scope_id text,class_id text default 'all',page_start integer default null)
returns table(place bigint,nickname text,car text,category text,ms integer,mine boolean,country text,seq bigint,total bigint)
language sql stable security invoker set search_path='' as $$
 select * from prl_private.daily_board(day_id,scope_id,class_id,page_start)
$$;

create function public.prl_daily_ghosts(day_id text,scope_id text,class_id text default 'all')
returns table(place bigint,delta integer,ms integer,replay jsonb)
language sql stable security invoker set search_path='' as $$
 select * from prl_private.daily_ghosts(day_id,scope_id,class_id)
$$;

create function public.prl_daily_alerts()
returns table(day text,scope text,category text)
language sql stable security invoker set search_path='' as $$
 select * from prl_private.daily_alerts()
$$;

grant usage on schema prl_private to authenticated;
revoke all on function public.prl_daily_today(),public.prl_daily_now(),
 public.prl_daily_prizes(),prl_private.daily_prizes(),
 public.prl_daily_alerts(),prl_private.daily_alerts(),
 public.prl_daily_ghosts(text,text,text),prl_private.daily_ghosts(text,text,text),
 public.prl_daily_get_profile(),prl_private.daily_get_profile(),
 public.prl_daily_profile(text,jsonb,boolean),prl_private.daily_profile(text,jsonb,boolean),
 public.prl_daily_submit(text,text,text,integer,jsonb,jsonb),prl_private.daily_submit(text,text,text,integer,jsonb,jsonb),
 public.prl_daily_board(text,text,text,integer),prl_private.daily_board(text,text,text,integer) from public,anon;
grant execute on function public.prl_daily_today(),public.prl_daily_now(),
 public.prl_daily_prizes(),prl_private.daily_prizes(),
 public.prl_daily_alerts(),prl_private.daily_alerts(),
 public.prl_daily_ghosts(text,text,text),prl_private.daily_ghosts(text,text,text),
 public.prl_daily_get_profile(),prl_private.daily_get_profile(),
 public.prl_daily_profile(text,jsonb,boolean),prl_private.daily_profile(text,jsonb,boolean),
 public.prl_daily_submit(text,text,text,integer,jsonb,jsonb),prl_private.daily_submit(text,text,text,integer,jsonb,jsonb),
 public.prl_daily_board(text,text,text,integer),prl_private.daily_board(text,text,text,integer) to authenticated;
