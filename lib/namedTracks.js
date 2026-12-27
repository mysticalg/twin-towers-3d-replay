/* Named accounts are an overlay. Location observations stay separate from
   the population queue, names of unknown people and outcomes. */
((U)=>{
'use strict';
const R=U.escapeRoutes, {min,max,abs}=Math;
const sources={
 cherry:['Voices · Stephen Cherry','https://voicescenter.org/living-memorial/victim/stephen-patrick-cherry-steve'],
 zeplin:['Voices · Marc Zeplin','https://voicescenter.org/living-memorial/victim/marc-scott-zeplin-zep'],
 northwest:['The Observer · 09:01 and 09:35','https://www.theguardian.com/world/2002/aug/18/september11.usa3'],
 synapse:['Rediff · 09:17 email','https://www.rediff.com/news/report/good-men-must-die-but-death-cannot-kill-their-names/20110914.htm'],
 ortiz:['9/11 Memorial · Rescue on 89','https://www.911memorial.org/connect/blog/remembering-pablo-ortiz-hero-88th-floor'],
 den:['9/11 Memorial · Oral histories','https://www.911memorial.org/learn/resources/oral-histories'],
 doors:['Dianne DeFontes · Interview','https://www.911memorial.org/sites/default/files/inline-files/Dianne%20DeFontes%20Transcript.pdf'],
 army:['U.S. Army · Rick Rescorla','https://www.army.mil/article/155632/'],
 family27:['Chavie Zelmanowitz · Family account','https://jewishaction.com/uncategorized/08/2011/9_11_ten_years_later/'],
 ed:['Janet Beyea · Family account','https://www.thewrap.com/911-diary-ed-beyea-abe-zelmanowitz-janet-beyea-september-11-9-11-sept-11-tributes/'],
 pa106:['Port Authority transcript coverage · The Guardian','https://www.theguardian.com/world/2003/aug/30/september11.usa'],
 olender:['Calls from the restaurant · LA Times','https://www.latimes.com/archives/la-xpm-2003-aug-29-na-wtc29-story.html'],
 hanley:['Hanley call · CBS News','https://www.cbsnews.com/news/families-hear-twin-towers-911-calls/'],
 court:['U.S. District Court · §§19–20','https://coop.vaed.uscourts.gov/moussaoui/exhibits/prosecution/ST00004.pdf#page=8'],
 ems:['Doi call · Associated Press via EMS1','https://www.ems1.com/mass-casualty-incidents-mci/articles/anguish-of-911-returns-in-newly-released-tapes-UittfTN9XsG1v7tm/'],
 doi:['Doi at work · The Independent','https://www.independent.co.uk/news/world/americas/9-11final-calls-twin-towers-b2163982.html'],
 p17:['U.S. District Court · Exhibit P200017','https://coop.vaed.uscourts.gov/moussaoui/exhibits/prosecution/P200017.html'],
 corner:['Cosgrove · Published transcription','https://georgespencer.substack.com/p/man-in-the-tower'],
 jos:['Mary Jos · Interview, pp. 19–20','https://www.crono911.org/Portals/0/Documenti/NYT%20South%20Tower.pdf#page=19'],
 wein:['Judy Wein · Interview, pp. 20–22','https://www.crono911.org/Portals/0/Documenti/NYT%20South%20Tower.pdf#page=20'],
 w78:['Judy Wein · Sky lobby','https://www.crono911.org/Portals/0/Documenti/NYT%20South%20Tower.pdf#page=21'],
 w40:['Judy Wein · Descent and lift','https://www.crono911.org/Portals/0/Documenti/NYT%20South%20Tower.pdf#page=22'],
 church:['Mary Jos · Street account','https://www.crono911.org/Portals/0/Documenti/NYT%20South%20Tower.pdf#page=20'],
 rockland:['Rockland County memorial · p. 64','https://media.voicesofseptember11.org/living_memorial/pdf/shared_rocklandcountybook_001.pdf#page=64'],
 red:['9/11 Memorial · Sky lobby','https://www.911memorial.org/connect/blog/remembering-man-red-bandana'],
 cloth:['9/11 Museum · Red bandana','https://collection.911memorial.org/Detail/objects/26703/rel/1'],
 bc:['Boston College · Witnesses','https://www.bc.edu/bc-web/bcnews/campus-community/alumni/welles-remy-crowther.html'],
 m1:['Commission interview · B1','https://web.archive.org/web/20160323084209id_/http://newsfocus.org/Docs/Rodriguez_1.pdf#page=2'],
 m2:['Commission interview · Stairs','https://web.archive.org/web/20160323084209id_/http://newsfocus.org/Docs/Rodriguez_1.pdf#page=3'],
 m3:['Commission interview · Exit','https://web.archive.org/web/20160323084209id_/http://newsfocus.org/Docs/Rodriguez_1.pdf#page=4'],
 flash:['9/11 Memorial · Flashlight','https://www.911memorial.org/connect/blog/flashlight-symbolizes-survivors-journey-safety'],
 hearing:['Commission hearing · May 18','https://www.911commission.gov/archive/hearing11/9-11Commission_Hearing_2004-05-18.htm'],
 clark:['PBS · Brian Clark','https://www.pbs.org/wgbh/nova/wtc/above.html']
};
const A='Event reference',F='Reported floor',B='Reported area',T='Reported stair',D='Reported direction',H='Shared account';
const M='Reported minute',I='Illustrative landing';
const band='Times between the impacts and the later returns are illustrative. The account describes three visits to the sky lobby. The county memorial places the lower turn at 61. The replay illustrates one round trip, with later reports shown separately.';
const memo='Based on the Commission staff summary of the June 8, 2004 interview with William Rodriguez. His recollection is one account. The subgrade layout, precise route and times between events are illustrative.';
const pair='Clark and Praimnath described their meeting and descent through Stair A. The stair path is schematic. There is no matching of named people to the anonymous cases in the counts.';
const note27=' The interview summary refers to Ed Zelmanowitz. The family account identifies Beyea’s colleague as Abraham Zelmanowitz. The two sources are linked by that account, without assuming the men were at a particular stair door.';
const stories=[
 {slug:'crowther',name:'Welles Crowther',search:'Welles Remy man in the red bandana bandanna bandana rojo',job:'Equities trader · volunteer firefighter',w:2,role:3,color:'#ff9a89',brief:'The man in the red bandana · sky lobby',scope:band,refs:['red','cloth','rockland','bc'],
 points:[
  ['08:46:30',104,'office',A,'Office on 104','The museum places Crowther at work in the South Tower as the North Tower was struck.','cloth'],
  ['09:02:59',78,'sky',A,'Sky lobby on 78','The museum account places him on 78 around the second impact. His route down from 104 is uncertain.','cloth','gap'],
  ['09:07:15',78,'A',T,'Showing the way down','Survivors recalled a man with a red bandana directing people to the stairs and helping an injured woman. The damaged passage was Stair A.','red','walk'],
  ['09:18:00',61,'A',F,'Escorting a group down','The county memorial describes survivors reaching clearer air on 61. The time and the exact turning point within the floor are estimates.','rockland','stairs'],
  ['09:30:00',78,'A',D,'Back up toward the sky lobby','Crowther went back up to help more people. Neither the return time nor each landing is established.','cloth','stairs'],
  ['09:46:00',78,'sky',B,'Another sky lobby visit','The memorial recounts three trips to the sky lobby. The intervening paths and any further turn levels are unknown. This is a separate location report.','red','gap'],
  ['09:58:59',1,'lobby',B,'Reported in the lobby','The county memorial places Crowther in the ground-floor lobby as the tower fell. This is a separate account. His route there and exact position are unknown.','rockland','gap']
 ]},
 {slug:'rodriguez',name:'William Rodriguez',search:'William Rodríguez Willy Willie custodian janitor porter cleaner ABM basement',job:'North Tower · maintenance porter',w:1,role:1,color:'#73e4d4',brief:'B1, the stairs and the West Street exit',scope:memo,refs:['m1','m2','m3'],
 points:[
  ['08:46:30','B1','office',A,'ABM office · B1','Rodriguez recalled being in the basement office when the North Tower was struck.','m1'],
  ['08:47:40','B1','office',H,'Felipe David reaches the office','Rodriguez said David came into the office and that he helped him outside. The elapsed time is unknown.','m1','hold'],
  ['08:50:30',1,'aid',H,'At an ambulance outside','Rodriguez described taking David to an ambulance. The exit, curb and vehicle are unlocated. The symbol represents a handoff outside.','m1','gap'],
  ['08:53:30','B1','back',B,'Return to the basement','He said he went down again to see who was left. His account mentions water in the lower levels.','m2','gap'],
  ['08:56:00','B1','lift',B,'Lower elevator area','He described helping two men in a stalled car between B2 and B3. The marker shows the access area. His own exact level is unclear.','m2','walk'],
  ['09:03:00',1,'express',B,'Lobby · express lifts','He recalled joining firefighters in the lobby and using keys to open stair doors. The group’s unit is unknown.','m2','gap'],
  ['09:05:00',2,'A',T,'Ascending Stair A','His interview identifies A as the route up. The animation starts on the first modelled A landing.','m2','gap'],
  ['09:28:00',27,'A',F,'Contact on 27','Rodriguez said he alerted firefighters to a person who needed assistance. His interview identifies Edward Beyea and a colleague on this floor.','m2','stairs'],
  ['09:38:30',39,'A',F,'Reaching 39','He recalled encountering more firefighters on 39 before the decision to descend.','m2','stairs'],
  ['09:40:00',39,'B',T,'Changing to Stair B','He placed the return journey on Stair B. The cross-floor path is estimated.','m2','walk'],
  ['09:51:00',27,'B',F,'Passing 27 again','On the way down, Rodriguez recalled firefighters preparing to carry Beyea downstairs. Where they went after this point is unknown.','m2','stairs'],
  ['09:58:59',18,'B',A,'On 18 as the South Tower fell','He associated the shaking on this level with the collapse of the South Tower. The clock uses that event as a reference.','m3','stairs'],
  ['10:24:30',1,'B',B,'North Tower lobby','He described firefighters entering the stairwell and debris in the lobby. This arrival time is estimated.','m3','stairs'],
  ['10:28:22',1,'truck',A,'Outside · fire apparatus','He described taking cover under a fire truck as the North Tower fell. No exact truck or position is identified.','m3','gap']
 ]},
 {slug:'david',name:'Felipe David',search:'filipo felippe filipe felip david basement B1',job:'North Tower · basement account',w:1,role:1,color:'#a2c5ff',brief:'The B1 office and the ambulance handoff',scope:memo+' These two points come from Rodriguez’s account of David. There is no verified continuous path or ambulance position.',refs:['m1','m2'],
 points:[
  ['08:47:40','B1','david',H,'ABM office · B1','Rodriguez recalled seeing Felipe David come into the office. Their positions in the room are schematic.','m1'],
  ['08:50:30',1,'handoff',H,'Ambulance handoff','Rodriguez said he helped David to an ambulance outside. No subsequent route is assigned.','m1','gap']
 ]},
 {slug:'clark',name:'Brian Clark',search:'Euro Brokers warden flashlight',job:'South Tower · fire warden',w:2,role:3,color:'#99e3ff',brief:'From 84 to Stanley Praimnath on 81',scope:pair,refs:['hearing','flash','clark'],points:[
  ['09:02:59',84,'office',A,'On 84 at impact','Clark described leaving the 84th floor and turning into Stair A.','clark'],
  ['09:04:00',84,'A',T,'Stair A','Clark and others began descending toward the damaged floors.','hearing','walk'],
  ['09:05:30',81,'A',F,'Hearing a call for help','On 81, Clark heard Stanley Praimnath calling from behind a partition.','hearing','stairs'],
  ['09:08:30',81,'meet',H,'Meeting on 81','The two described getting past the obstruction. The precise interior position is unknown.','flash','walk'],
  ['09:10:00',81,'A',T,'Back to Stair A','They set out together. The route through the damaged area was dark.','hearing','walk'],
  ['09:12:15',78,'A',T,'Through the impact levels','Clark recalled smoke and water on the stairs. He estimated the location near levels 78 and 77.','hearing','stairs'],
  ['09:30:00',44,'A',F,'Passing 44','Clark told the Commission he called for help for an injured person he had passed on 44. The call time is not assigned here.','hearing','stairs'],
  ['09:54:30',2,'A',D,'Lower levels','The two escaped. The last stair landing and the replay time stand in for the end of the descent.','flash','stairs']
 ]},
 {slug:'praimnath',name:'Stanley Praimnath',search:'Stan flashlight South 81 Clark',job:'South Tower · office worker',w:2,role:0,color:'#e3bcff',brief:'From the office on 81 to Stair A',scope:pair,refs:['hearing','flash'],offset:.31,points:[
  ['09:02:59',81,'inside',A,'Back on 81 at impact','After starting to evacuate, Praimnath returned to his office. He described being trapped behind debris.','flash'],
  ['09:08:30',81,'alight',H,'Meeting Brian Clark','He called for help and Clark found him. The obstruction and their precise positions are unknown.','flash','gap'],
  ['09:10:05',81,'A',T,'Entering Stair A','They began their descent together. The spacing of their two markers is illustrative.','hearing','walk'],
  ['09:12:20',78,'A',T,'Passing the damaged levels','The two followed Stair A down past the impact area.','hearing','stairs'],
  ['09:30:05',44,'A',D,'Lower in the tower','The level comes from Clark’s recollection. Their relative positions on the descent are estimated.','hearing','stairs'],
  ['09:54:35',2,'A',D,'Lower levels','The two escaped. The position at the last A landing illustrates the end of the descent.','flash','stairs']
 ]},
 {slug:'hanley',name:'Christopher Hanley',search:'Chris Windows on the World 911 caller',job:'Conference attendee · Windows on the World',w:1,role:0,color:'#a7dcfa',brief:'A call from the conference on 106',refs:['hanley'],keep:true,
 scope:'The call places Hanley on 106. His question about opening the windows does not establish a particular window, a room position or his later movements.',points:[
  ['08:50:00',106,'conference',M,'Reporting smoke on 106','Hanley identified his floor during a call to emergency services. He was attending a conference at Windows on the World. The location within the restaurant is schematic.','hanley']
 ]},
 {slug:'olender',name:'Christine Olender',search:'Windows on the World 106 restaurant manager Port Authority calls guests',job:'Assistant general manager · Windows on the World',w:1,role:1,color:'#a5f2ce',brief:'Guests and staff gathered on 106',refs:['pa106','olender'],keep:true,
 scope:'Published accounts of the Port Authority calls describe guests and staff gathered on 106. The pin refers to that group area. The calls do not fix a window, a room coordinate or the whereabouts of each guest.',points:[
  ['09:01:00',106,'dining',B,'Organising the group','Olender sought evacuation guidance as smoke affected the restaurant and the stairs. The replay uses roughly fifteen minutes after impact to show the report. The time of each call is uncertain.','pa106']
 ]},
 {slug:'ortiz',name:'Pablo Ortiz',search:'Port Authority construction superintendent rescue De Martini Negron da Costa DeFontes',job:'Construction superintendent · Port Authority',w:1,role:3,color:'#f0d475',brief:'Opening a way out on 89',refs:['ortiz','doors','den'],
 scope:'The museum and Dianne DeFontes describe the rescue from the 89th floor. The replay separates the two floors because these accounts do not identify the precise staircase or clock times. Later rescue activity is outside this sequence.',points:[
  ['08:46:30',88,'port',A,'The office on 88','Ortiz and colleagues felt the impact. They gathered tools and went up to help.','ortiz'],
  ['08:52:40',89,'hall',F,'Reaching the group','DeFontes recalled a man in a yellow helmet with a flashlight. The museum identifies Ortiz as one of the rescuers.','ortiz','gap'],
  ['08:54:10',89,'door',H,'A blocked doorway','Ortiz and Frank De Martini helped open a damaged exit. The group could then reach a stairway. The door location shown here is illustrative.','doors','walk']
 ]},
 {slug:'demartini',name:'Frank De Martini',search:'Francis DeMartini Port Authority construction manager rescue Pablo Ortiz',job:'Construction manager · Port Authority',w:1,role:3,color:'#ffb988',brief:'From the Port Authority offices to the rescue on 89',refs:['den','ortiz','doors'],
 scope:'The accounts place De Martini with the rescue team from 88. No exact staircase, door position or later endpoint is inferred from the group report.',points:[
  ['08:46:30',88,'port2',A,'One floor below the group','De Martini was among the Port Authority employees who collected tools and went upstairs after impact.','ortiz'],
  ['08:54:10',89,'door2',H,'Helping to clear an exit','The museum ties De Martini and Pablo Ortiz to the opening of a jammed doorway used by DeFontes and others.','den','gap']
 ]},
 {slug:'defontes',name:'Dianne DeFontes',search:'Diane Defontes lawyer survivor law firm rescue 89',job:'Law firm employee · survivor',w:1,role:0,color:'#b4c6ff',brief:'A path down the hall to an exit on 89',refs:['doors','den','ortiz'],
 scope:'DeFontes remembered turning into the hallway and moving toward an exit at its far end. The hallway geometry and timing are an illustration. The record used here does not identify her precise stair route below 89.',points:[
  ['08:46:30',89,'law',A,'At work on 89','DeFontes described the impact and damage in the office. She later joined other people who needed a way out.','doors'],
  ['08:52:40',89,'hall2',H,'A rescuer reached the group','DeFontes recalled following a man with a flashlight. The museum associates this rescue with Ortiz and De Martini.','doors','walk'],
  ['08:54:30',89,'door3',B,'The door at the end of the hall','The rescuers had cleared another exit. DeFontes went through and descended, later encountering water on the stairs.','doors','walk']
 ]},
 {slug:'zelmanowitz',name:'Abraham Zelmanowitz',search:'Avremel Abe Ed Beyea blue cross coworkers 27 help',job:'Program analyst · Empire Blue Cross and Blue Shield',w:1,role:3,color:'#f7d096',brief:'Staying with Edward Beyea on 27',refs:['family27','ed','m2'],keep:true,
 scope:'Family recollections place the colleagues together. The paired markers show the reported floor. A later request to move does not establish where either person subsequently went.'+note27,points:[
  ['09:10:00',27,'team',H,'Waiting for assistance','Zelmanowitz told family that he was with his colleague Edward Beyea on 27. They were waiting for help to leave. The exact time and waiting area are unknown.','family27'],
  ['09:28:00',27,'team',H,'A second account on 27','The Rodriguez interview identifies a colleague assisting Beyea. The family account identifies him as Abraham. The model synchronises the reports for comparison.','m2','gap']
 ]},
 {slug:'beyea',name:'Edward Beyea',search:'Ed Abe Zelmanowitz assistance wheelchair Empire Blue Cross Blue Shield',job:'Program analyst · Empire Blue Cross and Blue Shield',w:1,role:7,color:'#e9bdff',brief:'Waiting for assistance with Abraham Zelmanowitz',refs:['ed','family27','m2','m3'],keep:true,
 scope:'Both families describe the colleagues waiting on 27. The markers are separate from the simulation of people receiving evacuation assistance.'+note27,points:[
  ['09:10:00',27,'team2',H,'With a colleague on 27','Beyea and Abraham Zelmanowitz stayed together while waiting for assistance. Only their shared level is mapped. No subsequent route is assumed.','family27'],
  ['09:28:00',27,'team2',H,'Help requested on 27','The interview with William Rodriguez places Beyea on this level. This time is linked to the simulated ascent for comparison.','m2','gap'],
  ['09:51:00',27,'team2',H,'A later report on the return','Rodriguez recalled firefighters preparing to carry Beyea down. The account does not establish how far they got or the stair they used.','m2','gap']
 ]},
 {slug:'wein',name:'Judy Wein',search:'Judith Aon sky lobby Gigi Singer Welles Crowther red bandana desk 40',job:'Aon · survivor',w:2,role:0,color:'#9eeed6',brief:'The north end of the sky lobby and the stairs to 40',refs:['wein','w78','w40','red','rockland'],offset:.22,
 scope:'Wein recalled descending from 103, stopping in the crowded lobby on 78, moving south and back north, then reaching the stairs. She remembered calling out floors 60, 55 and 53. The clock between impacts and the choice of stair for each descent are illustrative. Neither the ambulance position nor a specific desk has been identified.',points:[
  ['08:46:30',103,'corner',A,'The office on 103','Wein saw the effects of the North Tower impact from her corner office and decided to leave.','wein'],
  ['08:48:20',103,'A',I,'Starting down','She described a busy stairwell. The replay uses Stair A as an illustration. Her initial stair was not identified in this account.','wein','gap'],
  ['09:00:00',78,'A',F,'Stopping on 78','Wein stopped at the transfer floor, hoping to learn more. The landing and arrival time are estimated.','w78','stairs'],
  ['09:02:59',78,'northBay',A,'Near the express lifts','Wein placed herself and colleagues in the northern half of the crowded sky lobby when the aircraft hit.','w78','walk'],
  ['09:05:00',78,'southDesk',D,'Toward the communications desk','She described moving toward the south side to look for a way to communicate or put out fires. The desk was gone.','w40','walk'],
  ['09:06:30',78,'northBay',D,'Back toward the light','Wein returned to the lighter north side. She recalled helping a man in a red bandana find a fire extinguisher.','w40','walk'],
  ['09:09:00',78,'A',I,'A route downstairs','Wein said the man directed them to the stairs. She went down with Gigi Singer and Ed Nicholls. The museum identifies the man as Welles Crowther.','w40','walk'],
  ['09:26:30',60,'A',F,'Calling out floor numbers','As she descended, Wein called out levels so her colleague could hear where she was.','w40','stairs'],
  ['09:30:45',55,'A',F,'Passing 55','Wein recalled meeting firefighters somewhere in the fifties. Their exact level is unknown.','w40','stairs'],
  ['09:32:35',53,'A',F,'Reporting the need for help','She recalled 53 among the floors she called out. She told responders that people on 78 needed assistance.','w40','stairs'],
  ['09:47:50',40,'A',F,'The lift bank on 40','Wein described reaching 40 and taking an elevator. She was outside in an ambulance by the time the South Tower fell. The lift and exit routes are unknown.','w40','stairs']
 ]},
 {slug:'jos',name:'Mary Jos',search:'New York State tax department taxation Ling Young Eric Thompson elevator sky lobby Church Street',job:'State tax department supervisor · survivor',w:2,role:0,color:'#b8dbff',brief:'From 86 to the sky lobby and a meeting on 77',refs:['jos','church'],offset:-.38,
 scope:'In her interview Jos distinguished what she remembered from what others later told her. The transfer to 78 is left unconnected. The stair and times on the descent are estimates. Church Street is shown at street scale with no assumed block or exact vehicle position.',points:[
  ['08:46:30',86,'tax',A,'Leaving work on 86','After the North Tower was hit, Jos decided to leave and called her husband. She did not remember the transfer to the sky lobby.','jos'],
  ['09:02:59',78,'northEnd',A,'The north end of the sky lobby','Jos was on 78 to transfer to an express lift. The account places her at the north end of the lobby.','church','gap'],
  ['09:06:10',78,'A',I,'Finding a stairway','She reached a stair door and called back to tell others about the exit. The model illustrates her route using Stair A.','church','walk'],
  ['09:07:30',77,'A',H,'Meeting Eric Thompson','One flight down she met Thompson. He helped her on the descent.','church','stairs'],
  ['09:48:30',2,'A',I,'Lower landings','The starting and ending levels of this illustrated descent stand in for the reported trip downstairs. Its exact pace and stair changes are unknown.','church','stairs'],
  ['09:53:30',1,'church',B,'An ambulance on Church Street','Jos described being in an ambulance with colleague Ling Young. Its precise location on Church Street and their route there are unknown.','church','gap']
 ]},
 {slug:'young',name:'Ling Young',search:'Mary Jos tax department sky lobby Welles Crowther red bandanna Church Street',job:'State tax department employee · survivor',w:2,role:0,color:'#ffc2a4',brief:'The sky lobby and an ambulance on Church Street',refs:['church','rockland'],points:[
  ['09:02:59',78,'lobbyY',A,'On the transfer floor','Mary Jos’s interview places her colleague Young on 78 at impact. The Rockland memorial names Young as a witness to Welles Crowther’s assistance.','church'],
  ['09:53:30',1,'church2',H,'With Mary Jos on Church Street','The interview places both colleagues in an ambulance on Church Street before the collapse. They need not have followed the same route to get there.','church','gap']
 ],scope:'These two reports do not establish one continuous descent. The markers indicate only the floor and the street. The ambulance itself has not been identified.'},
 {slug:'rescorla',name:'Rick Rescorla',search:'Cyril Richard Rescorla Morgan Stanley security army 44th 10th floor',job:'Security director · Morgan Stanley',w:2,role:2,color:'#b2d9fd',brief:'Evacuation from 44 and a later report on 10',refs:['army'],keep:true,
 scope:'The Army account gives a starting office and a later sighting. It describes him going back inside and heading up. These reports do not identify a continuous path, stair, exact return time or destination.',points:[
  ['08:46:30',44,'security',A,'Starting the evacuation','Rescorla saw the first impact from his office on 44 and began directing colleagues to evacuate.','army'],
  ['09:56:00',10,'return',D,'Heading back up','The Army account places him heading upward on 10 shortly before the South Tower fell. This replay time is approximate.','army','gap']
 ]},
 {slug:'doi',name:'Melissa Doi',search:'IQ Financial Systems 911 caller dispatcher south tower',job:'Business development manager · IQ Financial Systems',w:2,role:0,color:'#fac592',brief:'A call from floor 83',refs:['court','ems','doi'],keep:true,
 scope:'The court record identifies Doi and her workplace. Reporting on the call associates her with floor 83 and gives its start to the minute. The record does not support a room coordinate or a path toward a given window.',points:[
  ['09:02:59',83,'iq',A,'At work on 83','Doi was at work on 83 when the South Tower was struck. The diamond marks the floor only.','doi'],
  ['09:17:00',83,'iq',M,'Contact with emergency services','Doi reached a dispatcher from the 83rd floor. The clock is rounded to the reported minute. No position after the call is inferred.','ems','gap']
 ]},
 {slug:'cosgrove',name:'Kevin Cosgrove',search:'Kevin Michael Aon 99 105 northwest corner office World Financial Center dispatcher 911',job:'Aon · claims executive',w:2,role:0,color:'#e7befa',brief:'The northwest side of floor 105',refs:['court','p17','corner'],keep:true,
 scope:'The federal stipulation identifies a workplace on 99. The dispatcher and caller refer to 105 during the last call. The pin represents the northwest area described in a published transcription. It does not locate the caller at a particular window. No trip from 99 is assumed.',points:[
  ['09:54:00',105,'nw',B,'The northwest area','The emergency call places Cosgrove on 105, toward the northwest corner overlooking the Financial Center. The replay uses an approximate time. Only the area is shown.','corner']
 ]},
 {slug:'lee',name:'Stuart Lee',search:'Data Synapse DataSynapse conference 106 Windows on the World west office message email',job:'Data Synapse · vice president',w:1,role:0,color:'#f6c184',brief:'A message from a west-facing office on 106',refs:['synapse','northwest'],keep:true,
 scope:'The 09:17 email describes an office facing west. Other reports describe a group in the northwest corner. Neither identifies a particular desk or window for Lee. His location after the email is unknown.',points:[
  ['09:17:00',106,'westOffice',M,'A west-facing office','Lee emailed his office from 106. He described smoke beyond the room where his group had taken shelter. The diamond marks the side he reported.','synapse']
 ]},
 {slug:'cherry',name:'Stephen Cherry',search:'Steve Patrick Cantor Fitzgerald equities intercom squawk box 104',job:'Cantor Fitzgerald · equities',w:1,role:0,color:'#e6bd88',brief:'Calling other offices from the south side of 104',refs:['northwest','cherry'],keep:true,
 scope:'The account locates Cherry and Marc Zeplin in the equities trading area. The displayed time comes from the section heading. Their desk position and subsequent movements are unknown.',points:[
  ['09:01:00',104,'equities',B,'An open intercom','Cherry and Marc Zeplin used an intercom in the southern part of the floor. Cherry asked if anyone could hear them. A trader in Chicago heard the call.','northwest']
 ]},
 {slug:'zeplin',name:'Marc Zeplin',search:'Scott Zep Cantor Fitzgerald equities intercom squawk box 104',job:'Cantor Fitzgerald · equities',w:1,role:0,color:'#b1cfed',brief:'An intercom call with Stephen Cherry',refs:['northwest','zeplin'],keep:true,
 scope:'The two markers refer to a single account of an intercom call. The report gives the side of the floor. The replay time and marker placement are approximate. No subsequent route is drawn.',points:[
  ['09:01:00',104,'equities2',B,'The equities desks','Zeplin and Stephen Cherry reached other Cantor offices over the intercom from the south side of 104. The account distinguishes this group from the northwest room.','northwest']
 ]},
 {slug:'rosenblum',name:'Andrew Rosenblum',search:'Cantor Fitzgerald 104 northwest conference room windows Kornblum Jill',job:'Cantor Fitzgerald · floor 104',w:1,role:0,color:'#f6bd83',brief:'A conference room in the northwest corner',refs:['northwest'],keep:true,
 scope:'The Observer places these calls in its 09:01 and 09:35 sections. The times are approximate. The outline of the room and individual positions between the calls are unknown.',points:[
  ['09:01:00',104,'nwRoom',B,'Calling home','Rosenblum asked his wife Jill to contact families. He gave her numbers from the conference room where roughly 40 to 50 colleagues had gathered.','northwest'],
  ['09:35:00',104,'nwRoom',B,'Keeping smoke out','The group covered vents with jackets. Rosenblum told Barry Kornblum they broke windows to let air in. The account places about 50 others in the room.','northwest','gap']
 ]}
];
// Cross-links relate the reports. Only the cited witnesses establish a meeting.
const related=[
 [['cherry',1],['zeplin',1]],
 [['rodriguez',2],['david',1]],[['rodriguez',3],['david',2]],
 [['rodriguez',8],['beyea',2],['zelmanowitz',2]],[['rodriguez',11],['beyea',3]],
 [['beyea',1],['zelmanowitz',1]],[['ortiz',1],['demartini',1]],
 [['ortiz',2],['defontes',2]],[['ortiz',3],['demartini',2],['defontes',3]],
 [['clark',4],['praimnath',2]],[['jos',6],['young',2]],[['wein',6],['crowther',3]]
];
U.accountList={stories,sources,related}
})(SiteStudy);
