/* Named accounts are an overlay. Location observations stay separate from
   the population queue, names of unknown people and outcomes. */
((U)=>{
'use strict';
const R=U.escapeRoutes, {min,max,abs}=Math;
const sources={
 rockland:['Rockland County memorial · p. 64','https://media.voicesofseptember11.org/living_memorial/pdf/shared_rocklandcountybook_001.pdf#page=64'],
 red:['9/11 Memorial · Sky lobby','https://www.911memorial.org/connect/blog/remembering-man-red-bandana'],
 cloth:['9/11 Museum · Red bandana','https://collection.911memorial.org/Detail/objects/26703/rel/1'],
 bc:['Boston College · Witnesses','https://www.bc.edu/bc-web/bcnews/campus-community/alumni/welles-remy-crowther.html'],
 m1:['Commission interview · B1','https://www.newsfocus.org/Docs/Rodriguez_1.pdf#page=2'],
 m2:['Commission interview · Stairs','https://www.newsfocus.org/Docs/Rodriguez_1.pdf#page=3'],
 m3:['Commission interview · Exit','https://www.newsfocus.org/Docs/Rodriguez_1.pdf#page=4'],
 flash:['9/11 Memorial · Flashlight','https://www.911memorial.org/connect/blog/flashlight-symbolizes-survivors-journey-safety'],
 hearing:['Commission hearing · May 18','https://www.911commission.gov/archive/hearing11/9-11Commission_Hearing_2004-05-18.htm'],
 clark:['PBS · Brian Clark','https://www.pbs.org/wgbh/nova/wtc/above.html']
};
const A='Event reference',F='Reported floor',B='Reported area',T='Reported stair',D='Reported direction',H='Shared account';
const band='Times between the impacts and the later returns are illustrative. The account describes three visits to the sky lobby. The county memorial places the lower turn at 61. The replay illustrates one round trip, with later reports shown separately.';
const memo='Based on the Commission staff summary of the June 8, 2004 interview with William Rodriguez. His recollection is one account. The subgrade layout, precise route and times between events are illustrative.';
const pair='Clark and Praimnath described their meeting and descent through Stair A. The stair path is schematic. There is no matching of named people to the anonymous cases in the counts.';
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
  ['09:28:00',27,'A',F,'Contact on 27','He described alerting firefighters to someone who needed assistance at this level.','m2','stairs'],
  ['09:38:30',39,'A',F,'Reaching 39','He recalled encountering more firefighters on 39 before the decision to descend.','m2','stairs'],
  ['09:40:00',39,'B',T,'Changing to Stair B','He placed the return journey on Stair B. The cross-floor path is estimated.','m2','walk'],
  ['09:51:00',27,'B',F,'Passing 27 again','Rodriguez recalled seeing a rescue in progress as he came back down.','m2','stairs'],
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
 ]}
];
U.accountList={stories,sources}
})(SiteStudy);
