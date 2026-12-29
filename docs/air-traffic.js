window.SiteStudy={};
/* Flight windows in tower coordinates. Local time in seconds after midnight.
   Positions and paths are estimates. A sighting is never a tail number. */
SiteStudy.airBook={paths:[
 {"id":"radio","label":"WCBS Newsradio 880","kind":"radio","crew":"news","source":"account","t":31720.0,"pts":[[0.0,-4850.0,7990.0,395.0],[55.0,-3410.0,5560.0,396.0],[105.0,-2410.0,3400.0,381.0],[158.0,-1290.0,1330.0,363.0],[194.0,-785.0,615.0,355.0],[230.0,-536.0,284.0,368.0],[260.0,-510.0,107.0,375.0],[330.0,-555.0,-131.0,371.0],[426.0,-482.0,-422.0,366.0],[504.0,-274.0,-744.0,365.0],[578.0,72.0,-940.0,366.0],[643.0,351.0,-1030.0,357.0],[720.0,613.0,-963.0,362.0],[771.0,640.0,-835.0,367.0],[791.0,451.0,-816.0,366.0],[815.0,-122.0,-713.0,377.0],[840.0,-531.0,-229.0,378.0],[859.0,-550.0,290.0,398.0],[900.0,-1180.0,1490.0,406.0],[950.0,-2750.0,3350.0,453.0],[1038.0,-6250.0,6500.0,465.0]]},
 {"id":"rescue","label":"NYPD · rescue 412","kind":"rescue","crew":"police","source":"account","t":31920.0,"pts":[[0.0,8500.0,-6190.0,323.0],[54.0,5500.0,-4390.0,326.0],[122.0,1940.0,-2980.0,310.0],[155.0,355.0,-2080.0,286.0],[184.0,-505.0,-1080.0,278.0],[210.0,-695.0,-300.0,280.0],[234.0,-480.0,90.0,303.0],[261.0,-252.0,245.0,350.0],[298.0,-121.0,251.0,399.0],[338.0,-82.0,201.0,443.0],[360.0,-70.0,152.0,472.0],[395.0,14.0,169.0,482.0],[441.0,192.0,173.0,471.0],[480.0,323.0,70.0,437.0],[539.0,461.0,-41.0,385.0],[572.0,502.0,-125.0,354.0],[605.0,456.0,-210.0,319.0],[626.0,353.0,-259.0,312.0],[646.0,243.0,-249.0,303.0],[652.0,196.0,-227.0,299.0],[655.0,178.0,-207.0,303.0],[657.0,173.0,-187.0,311.0],[659.0,183.0,-162.0,326.0],[662.0,223.0,-145.0,344.0],[667.0,316.0,-148.0,363.0],[679.0,540.0,-315.0,354.0],[708.0,900.0,-1125.0,240.0],[741.0,1080.0,-1680.0,134.0],[766.0,1088.0,-1808.0,62.0]],"livery":1},
 {"id":"second","label":"NYPD · second 412","kind":"rescue","crew":"police","source":"area","t":31990.0,"pts":[[0.0,7790.0,-5340.0,329.0],[76.0,4075.0,-3250.0,355.0],[139.0,1530.0,-1490.0,361.0],[192.0,744.0,-385.0,387.0],[240.0,534.0,62.0,413.0],[328.0,331.0,292.0,428.0],[434.0,66.0,376.0,432.0],[512.0,-132.0,413.0,427.0],[592.0,-245.0,424.0,451.0],[660.0,-472.0,403.0,463.0],[720.0,-420.0,300.0,442.0],[779.0,-291.0,272.0,443.0],[901.0,-102.0,407.0,458.0],[1035.0,212.0,382.0,427.0],[1149.0,362.0,309.0,407.0],[1315.0,540.0,8.0,369.0],[1428.0,795.0,-355.0,380.0],[1520.0,3409.0,-1652.0,428.0],[1634.0,8900.0,-4850.0,411.0]],"livery":2},
 {"id":"liberty","label":"WABC · NewsCopter 7","kind":"news","crew":"news","source":"account","t":32398.0,"pts":[[0.0,-3180.0,-6752.0,455.0],[66.0,-1360.0,-5090.0,425.0],[117.0,-590.0,-4320.0,391.0],[159.0,-395.0,-4090.0,387.0],[182.0,-280.0,-4060.0,392.0],[215.0,-709.0,-3940.0,402.0],[260.0,-2080.0,-3850.0,431.0],[347.0,-6050.0,-3998.0,489.0]],"livery":1},
 {"id":"patrol","label":"NYPD · JetRanger","kind":"patrol","crew":"police","source":"account","t":32802.0,"pts":[[0.0,7910.0,-5700.0,359.0],[91.0,3560.0,-3040.0,366.0],[139.0,1029.0,-1853.0,379.0],[184.0,-249.0,-853.0,354.0],[210.0,-344.0,-456.0,365.0],[263.0,-249.0,-135.0,366.0],[327.0,-122.0,-99.0,378.0],[393.0,-101.0,-57.0,394.0],[477.0,-124.0,-15.0,397.0],[586.0,-109.0,11.0,389.0],[680.0,-134.0,-27.0,376.0],[831.0,-219.0,-84.0,373.0],[953.0,-260.0,-206.0,367.0],[1086.0,-383.0,-375.0,349.0],[1227.0,-460.0,-260.0,364.0],[1350.0,-478.0,-61.0,379.0],[1497.0,-445.0,179.0,401.0],[1650.0,-276.0,234.0,412.0],[1789.0,-171.0,185.0,399.0],[1898.0,-135.0,69.0,393.0],[2019.0,-159.0,-31.0,371.0],[2188.0,-121.0,-80.0,368.0],[2363.0,-156.0,-163.0,349.0],[2512.0,-233.0,-194.0,355.0],[2675.0,-373.0,-274.0,370.0],[2850.0,-510.0,-206.0,346.0],[2959.0,-480.0,53.0,393.0],[3020.0,-397.0,180.0,419.0],[3087.0,-295.0,222.0,424.0],[3135.0,-215.0,193.0,427.0],[3145.0,-239.0,181.0,435.0],[3164.0,-375.0,173.0,464.0],[3218.0,-641.0,118.0,493.0],[3273.0,-810.0,-479.0,449.0],[3332.0,-356.0,-2192.0,384.0],[3432.0,4102.0,-4445.0,345.0],[3522.0,8450.0,-6000.0,339.0]]},
 {"id":"west","label":"NYPD · rescue 412","kind":"rescue","crew":"police","source":"account","t":32940.0,"pts":[[0.0,1100.0,-1850.0,75.0],[50.0,337.0,-1272.0,222.0],[85.0,-285.0,-729.0,340.0],[122.0,-420.0,-202.0,405.0],[172.0,-315.0,19.0,428.0],[282.0,-227.0,127.0,451.0],[390.0,-202.0,84.0,465.0],[492.0,-198.0,9.0,458.0],[601.0,-268.0,-110.0,424.0],[710.0,-357.0,-186.0,386.0],[855.0,-405.0,-135.0,359.0],[1023.0,-370.0,3.0,400.0],[1135.0,-245.0,128.0,452.0],[1234.0,-148.0,114.0,468.0],[1280.0,-147.0,62.0,468.0],[1344.0,-202.0,-22.0,442.0],[1435.0,-310.0,-188.0,383.0],[1531.0,-353.0,-420.0,329.0],[1598.0,309.0,-1700.0,313.0],[1688.0,4420.0,-4130.0,310.0],[1778.0,9055.0,-5660.0,306.0]],"livery":1},
 {"id":"watch","label":"NYPD · observation","kind":"rescue","crew":"police","source":"area","t":34895.0,"pts":[[0.0,8230.0,-4970.0,410.0],[94.0,3535.0,-2530.0,420.0],[160.0,976.0,-701.0,408.0],[229.0,540.0,-219.0,368.0],[340.0,417.0,-120.0,382.0],[493.0,390.0,26.0,397.0],[565.0,326.0,65.0,402.0],[652.0,299.0,177.0,430.0],[789.0,330.0,337.0,465.0],[973.0,476.0,364.0,469.0],[1044.0,557.0,290.0,477.0],[1060.0,619.0,356.0,495.0],[1147.0,740.0,497.0,515.0],[1245.0,506.0,391.0,497.0],[1345.0,358.0,336.0,463.0],[1488.0,117.0,410.0,467.0],[1585.0,-64.0,375.0,442.0],[1777.0,-276.0,353.0,462.0],[1937.0,-364.0,241.0,444.0],[2005.0,-351.0,92.0,449.0],[2189.0,-290.0,-22.0,428.0],[2306.0,-320.0,-141.0,437.0],[2425.0,-362.0,-101.0,448.0],[2558.0,-411.0,12.0,460.0],[2777.0,-442.0,198.0,464.0],[2809.0,-460.0,207.0,471.0],[2833.0,-644.0,321.0,502.0],[2923.0,-1780.0,823.0,502.0],[3092.0,-8450.0,3860.0,547.0]],"livery":2},
 {"id":"cbs-s","label":"WCBS · Chopper 2","kind":"news","crew":"news","source":"view","t":35780.0,"pts":[[0.0,-699.04,-6783.05,446.48],[17.0,-707.33,-6772.99,445.31],[34.0,-706.47,-6764.75,443.56],[51.0,-698.57,-6759.07,441.6],[68.0,-687.84,-6756.26,439.84],[85.0,-679.37,-6756.18,438.64],[102.0,-677.66,-6758.44,438.25],[119.0,-685.27,-6762.48,438.76],[136.0,-702.11,-6767.71,440.05],[153.0,-725.42,-6773.59,441.86],[159.0,-734.35,-6775.73,442.55],[170.0,-750.56,-6779.64,443.81],[187.0,-772.38,-6785.38,445.5],[204.0,-786.69,-6790.32,446.58],[221.0,-791.44,-6793.89,446.83],[238.0,-787.37,-6795.52,446.18],[255.0,-777.71,-6794.67,444.79],[272.0,-767.3,-6791.01,442.93],[289.0,-761.1,-6784.53,440.99],[297.0,-760.78,-6780.61,440.16]],"fit":"R5192","livery":2},
 {"id":"pix-s","label":"WPIX · western view","kind":"news","crew":"news","source":"sector","t":35802.0,"pts":[[0.0,-7680.0,2410.0,523.0],[54.0,-6840.0,2010.0,497.0],[113.0,-6510.0,1920.0,488.0],[152.0,-6440.0,1850.0,484.0],[224.0,-6560.0,1670.0,477.0],[261.0,-6920.0,1500.0,453.0]],"livery":3},
 {"id":"river-low","label":"Hoboken · low at right","kind":"unknown","crew":"seen","source":"image","t":35818.5886,"pts":[[0.0,-991.37,608.23,81.02],[1.2679,-1042.09,608.66,84.07],[2.5359,-1090.64,611.78,89.26],[3.8038,-1140.73,613.24,94.31]],"first":3659,"last":3773,"edit":false,"sequence":1},
 {"id":"river-across","label":"Hoboken · right to left","kind":"unknown","crew":"seen","source":"image","t":35842.2122,"pts":[[0.0,-928.5,287.25,382.99],[2.027,-856.13,333.23,383.07],[4.0541,-781.97,381.05,382.7],[6.0811,-706.25,430.48,382.09],[8.1081,-629.21,481.32,381.46],[10.1351,-551.12,533.31,381.02],[12.1622,-472.24,586.23,380.99],[14.1892,-392.83,639.83,381.62],[16.2162,-313.19,693.84,383.14]],"first":4367,"last":4853,"edit":false,"sequence":2},
 {"id":"abc-s","label":"WABC · NewsCopter 7","kind":"news","crew":"news","source":"view","t":35850.0,"pts":[[0.0,-1517.33,7378.2,236.56],[17.0,-1524.88,7375.92,235.45],[34.0,-1526.34,7378.06,235.17],[51.0,-1519.36,7384.83,235.77],[68.0,-1504.18,7395.52,237.14],[89.0,-1478.28,7411.92,239.45],[102.0,-1461.68,7422.32,240.93],[119.0,-1443.44,7434.4,242.57],[136.0,-1432.41,7443.15,243.56],[153.0,-1430.04,7447.5,243.7],[170.0,-1435.15,7447.22,242.95],[187.0,-1444.28,7442.94,241.48],[204.0,-1452.66,7435.93,239.59]],"fit":"AR0639","livery":1},
 {"id":"fox-s","label":"WNYW · western view","kind":"news","crew":"news","source":"sector","t":35873.0,"pts":[[0.0,-6140.0,1490.0,445.0],[32.0,-5910.0,1405.0,431.0],[68.0,-5720.0,1380.0,420.0],[107.0,-5560.0,1417.0,432.0],[141.0,-5410.0,1578.0,452.0]],"livery":4},
 {"id":"northeast","label":"NYPD · rescue 412","kind":"rescue","crew":"police","source":"account","t":35884.0,"pts":[[0.0,8150.0,-5354.0,361.0],[55.0,5676.0,-3853.0,394.0],[130.0,2080.0,-1496.0,410.0],[180.0,604.0,-191.0,428.0],[219.0,305.0,179.0,441.0],[275.0,153.0,270.0,459.0],[377.0,106.0,190.0,464.0],[564.0,169.0,142.0,454.0],[795.0,194.0,98.0,423.0],[1018.0,116.0,184.0,440.0],[1312.0,159.0,102.0,455.0],[1444.0,143.0,146.0,459.0],[1611.0,93.0,171.0,447.0],[1710.0,115.0,152.0,435.0],[1746.0,124.0,144.0,434.0],[1813.0,118.0,152.0,434.0],[1819.0,121.0,155.0,435.0],[1826.0,145.0,184.0,444.0],[1838.0,247.0,283.0,475.0],[1868.0,476.0,436.0,495.0],[2004.0,662.0,788.0,485.0],[2218.0,850.0,834.0,459.0],[2490.0,949.0,756.0,428.0],[2698.0,1240.0,314.0,389.0],[2771.0,2675.0,-1358.0,357.0],[2895.0,8310.0,-5060.0,357.0]],"livery":1},
 {"id":"river-slow","label":"Hoboken · across the smoke","kind":"unknown","crew":"seen","source":"image","t":35892.4624,"pts":[[0.0,-701.86,15.56,395.0],[2.3328,-657.49,38.78,399.64],[4.6655,-614.75,60.1,403.36],[6.9983,-573.67,79.49,406.23],[9.3311,-534.28,96.93,408.33],[11.6638,-496.63,112.41,409.77],[13.9966,-460.75,125.89,410.63],[16.3294,-426.67,137.36,411.01],[18.6621,-394.42,146.8,410.99],[20.9949,-364.06,154.18,410.68],[23.3277,-335.6,159.49,410.17],[25.6604,-309.09,162.7,409.58],[27.9932,-284.56,163.81,409.01],[30.3259,-261.89,162.94,408.56],[32.6587,-240.82,160.41,408.34],[34.9915,-221.09,156.51,408.47],[37.3242,-202.42,151.56,409.06],[39.657,-184.53,145.88,410.23],[41.9898,-167.12,139.82,412.09],[44.3225,-149.9,133.69,414.78],[46.6553,-132.57,127.86,418.41],[48.9881,-114.81,122.67,423.11],[51.3208,-96.32,118.48,429.01],[53.6536,-76.76,115.67,436.24]],"first":5873,"last":7481,"edit":false,"sequence":3},
 {"id":"river-fast","label":"Hoboken · opposing passes","kind":"unknown","crew":"seen","source":"image","t":35903.073,"pts":[[0.0,-752.7,1141.84,320.52],[2.275,-765.99,1052.03,309.79],[4.55,-777.28,964.73,301.14],[6.825,-786.73,879.73,294.41],[9.1,-794.53,796.8,289.41],[11.375,-800.95,715.63,285.91],[13.65,-806.26,635.86,283.65],[15.925,-810.8,557.07,282.33],[18.2,-814.96,478.8,281.63],[20.475,-819.16,400.53,281.18],[22.75,-823.88,321.69,280.58],[25.025,-829.62,241.65,279.41]],"first":6191,"last":6941,"edit":false,"sequence":4},
 {"id":"river-left","label":"Hoboken · left beyond the dust","kind":"unknown","crew":"seen","source":"clip","t":36024.9948,"pts":[[0.0,-625.99,-63.23,325.72],[2.0771,-584.2,32.43,322.51],[4.1541,-541.61,129.04,319.91],[6.2312,-498.74,226.06,317.93],[8.3083,-456.08,322.96,316.57],[10.3854,-414.1,419.25,315.82],[12.4624,-373.25,514.44,315.69],[14.5395,-333.96,608.08,316.17],[16.6166,-296.63,699.72,317.26]],"first":9845,"last":10343,"edit":true,"sequence":5},
 {"id":"river-high","label":"Hoboken · higher in the picture","kind":"unknown","crew":"seen","source":"clip","t":36032.202,"pts":[[0.0,-991.44,400.91,323.0],[2.052,-993.02,437.93,323.06],[4.1041,-993.9,476.22,326.09],[6.1562,-994.06,515.63,331.03],[8.2082,-993.41,555.97,336.41],[10.2602,-991.91,597.12,341.16],[12.3123,-989.69,639.07,346.12],[14.3643,-986.91,681.88,352.52],[16.4164,-983.72,725.59,361.57]],"first":10061,"last":10553,"edit":true,"sequence":6},
 {"id":"river-late","label":"Hoboken · later rightward pass","kind":"unknown","crew":"seen","source":"clip","t":36527.1298,"pts":[[0.0,-915.36,1141.09,298.64],[2.0821,-965.56,1045.63,295.44],[4.1642,-1015.86,950.45,294.4],[6.2462,-1065.78,856.03,295.31],[8.3283,-1114.82,762.86,297.94],[10.4104,-1162.45,671.45,302.05]],"first":24894,"last":25206,"edit":true,"sequence":7},
 {"id":"pix-n","label":"WPIX · Air 11","kind":"news","crew":"news","source":"view","t":37502.0,"pts":[[0.0,-6756.24,1816.98,413.42],[17.0,-6743.52,1838.54,414.29],[34.0,-6730.02,1856.26,414.3],[51.0,-6717.79,1866.53,413.44],[68.0,-6708.36,1867.89,411.89],[85.0,-6702.48,1861.48,409.97],[102.0,-6700.11,1850.82,408.08],[119.0,-6700.51,1840.75,406.61],[136.0,-6702.62,1836.08,405.86],[153.0,-6705.39,1840.18,406.0],[170.0,-6708.09,1854.0,406.99],[187.0,-6710.42,1875.75,408.63],[200.0,-6712.02,1895.28,410.11],[221.0,-6714.67,1925.82,412.42],[238.0,-6717.18,1944.22,413.79],[255.0,-6719.98,1953.52,414.39],[272.0,-6722.56,1953.22,414.11],[289.0,-6724.0,1945.47,413.0],[306.0,-6723.21,1934.48,411.28],[323.0,-6719.25,1925.27,409.33],[340.0,-6711.66,1922.21,407.53],[357.0,-6700.77,1927.78,406.27],[373.0,-6688.51,1940.86,405.81]],"fit":"N179","livery":3},
 {"id":"abc-n","label":"WABC · NewsCopter 7","kind":"news","crew":"news","source":"view","t":37575.0,"pts":[[0.0,-1029.83,4684.88,407.54],[17.0,-1034.75,4676.85,405.59],[34.0,-1043.81,4670.41,403.78],[51.0,-1052.19,4667.13,402.5],[68.0,-1055.39,4668.16,402.01],[85.0,-1050.52,4673.9,402.41],[102.0,-1037.19,4683.89,403.62],[119.0,-1017.55,4696.79,405.39],[127.0,-1007.25,4703.34,406.31],[136.0,-995.68,4710.7,407.35],[153.0,-976.32,4723.47,409.09],[170.0,-963.45,4733.24,410.26],[187.0,-959.09,4738.71,410.6],[204.0,-962.7,4739.47,410.06],[221.0,-971.25,4735.97,408.74],[238.0,-980.2,4729.39,406.92],[255.0,-984.74,4721.32,404.97],[272.0,-981.31,4713.37,403.29],[289.0,-968.59,4706.88,402.25],[290.0,-967.57,4706.56,402.21]],"fit":"N2","livery":1},
 {"id":"cbs-n","label":"WCBS · Chopper 2","kind":"news","crew":"news","source":"view","t":37586.0,"pts":[[0.0,-1141.0,-3023.3,484.85],[17.0,-1130.27,-3021.74,482.95],[34.0,-1120.09,-3022.98,481.44],[51.0,-1115.21,-3025.49,480.65],[68.0,-1118.99,-3027.9,480.74],[85.0,-1132.45,-3029.34,481.68],[102.0,-1153.96,-3029.66,483.29],[116.0,-1174.99,-3029.4,484.88],[136.0,-1204.32,-3029.14,487.09],[153.0,-1223.34,-3029.83,488.5],[170.0,-1233.44,-3031.67,489.15],[187.0,-1233.91,-3034.25,488.92],[204.0,-1226.67,-3036.49,487.85],[221.0,-1215.73,-3036.9,486.17],[232.0,-1208.98,-3035.5,484.91]],"fit":"N36","livery":2},
 {"id":"nbc-n","label":"WNBC · northern view","kind":"news","crew":"news","source":"sector","t":37590.0,"pts":[[0.0,-2860.0,7140.0,442.0],[42.0,-2612.0,6810.0,437.0],[112.0,-2401.0,6577.0,439.0],[173.0,-2366.0,6526.0,450.0],[270.0,-2421.0,6712.0,462.0]],"livery":5},
 {"id":"garden","label":"WABC · WTC 7 view","kind":"news","crew":"news","source":"sector","t":48497.0,"pts":[[0.0,-1580.0,-4860.0,536.0],[58.0,-1230.0,-4682.0,510.0],[103.0,-1149.0,-4550.0,501.0],[158.0,-1113.0,-4486.0,503.0],[205.0,-1096.0,-4528.0,509.0],[251.0,-1137.0,-4740.0,515.0]],"livery":1},
 {"id":"guard","label":"New Jersey Guard · UH-60","kind":"guard","crew":"survey","source":"area","t":51960.0,"pts":[[0.0,-6620.0,-3760.0,534.0],[63.0,-3480.0,-2915.0,522.0],[120.0,-1260.0,-1920.0,515.0],[162.0,-723.0,-1168.0,508.0],[197.0,-762.0,-650.0,510.0],[234.0,-694.0,-97.0,507.0],[269.0,-437.0,407.0,519.0],[300.0,-114.0,782.0,521.0],[347.0,662.0,997.0,540.0],[399.0,1692.0,1190.0,559.0],[503.0,6027.0,2083.0,590.0]],"broad":true},
],cues:[
 {"id":"radio","t":31946.0,"title":"Traffic report from the Hudson","detail":"The radio crew saw the first impact from the Bronx, then went south toward the Battery. This pass shows its approach to Lower Manhattan.","ref":"radio"},
 {"id":"rescue","t":32274.0,"title":"North roof assessment","detail":"Two aircraft were dispatched at 08:50. At 08:58 a pilot reported that smoke and fire prevented landing. This is one possible position for the check.","ref":"commission"},
 {"id":"radio","t":32557.0,"title":"North from the Battery","detail":"The crew described turning north near roof height as smoke drifted their way. They later landed in New Jersey.","ref":"radio"},
 {"id":"liberty","t":32571.0,"title":"Near the Statue of Liberty","detail":"A radio crew placed NewsCopter 7 near the statue just before the second impact. The TV crew described seeing the plane while flying downtown.","ref":"wabc"},
 {"id":"rescue","t":32573.0,"title":"The turn near the South Tower","detail":"A rescue crew recalled turning back northwest, then pulling up and rolling right. Bank, timing and clearance here are estimates.","ref":"pilots"},
 {"id":"second","t":32755.0,"title":"A second rescue crew","detail":"The pilots described a second Bell 412 carrying a rappel team. A 09:06 instruction ruled out roof landings. This wider position is illustrative.","ref":"pilots"},
 {"id":"west","t":33156.0,"title":"Back on the west side","detail":"After a brief stop on Governors Island, the crew described another look at the roofs from the west. The exact return time is unknown.","ref":"pilots"},
 {"id":"patrol","t":33258.0,"title":"Looking toward the west windows","detail":"A JetRanger crew described moving close to the North Tower to report people at the windows. The crew did not give an exact clock time or distance.","ref":"pilots"},
 {"id":"west","t":34200.0,"title":"Another look at roof level","detail":"Around 09:30, police aviation again reported that a rooftop evacuation was impractical. The report does not identify this exact position or aircraft.","ref":"commission"},
 {"id":"watch","t":35460.0,"title":"Debris warning","detail":"At 09:51 an aviation crew warned of large pieces hanging from the South Tower. The transmission fixes a time, but does not locate a particular helicopter.","ref":"commission"},
 {"id":"river-low","t":35819.7886,"title":"Low at right","detail":"A small silhouette clears the dark rooftop and travels to the right, below the apparent roofline of the towers.","ref":"hoboken"},
 {"id":"river-across","t":35845.2122,"title":"Right to left","detail":"Follow the small dark shape as it moves left across pale smoke and into the open sky.","ref":"hoboken"},
 {"id":"river-slow","t":35901.4624,"title":"Across the smoke","detail":"The slower pass moves left toward the antenna. The shape is intermittently obscured. The motion through the smoke is estimated.","ref":"hoboken"},
 {"id":"river-fast","t":35909.073,"title":"Opposing passes","detail":"Two marks cross in opposite directions. Their different depths are one way to reproduce the sight lines. The aircraft are unidentified.","ref":"hoboken"},
 {"id":"watch","t":35932.0,"title":"South Tower from a police orbit","detail":"Police aviation reported the collapse immediately afterward. The exact view, direction and crew are unknown.","ref":"commission"},
 {"id":"abc-s","t":35933.0,"title":"South Tower from the north","detail":"The aerial recording provides a viewing direction for the South Tower collapse. Lens range and hover movement are estimates.","ref":"AR0639"},
 {"id":"cbs-s","t":35933.0,"title":"South Tower across the water","detail":"The WCBS television camera looked in from the south. Its fitted view is separate from the morning radio crew.","ref":"R5192"},
 {"id":"fox-s","t":35946.0,"title":"A second western sight line","detail":"The foreground skyline shifts relative to the towers between these broadcast views. A camera credit by itself cannot establish a distinct airframe.","ref":"R6128"},
 {"id":"pix-s","t":35953.0,"title":"Across the river as dust spreads","detail":"The western view shows dust spreading below the North Tower. This is a camera sector, with no independent range measurement.","ref":"R6420"},
 {"id":"river-left","t":36034.9948,"title":"Left beyond the dust","detail":"The silhouette moves left and reappears against open sky. The time in this edit lies outside the synchronized audio interval.","ref":"hoboken"},
 {"id":"river-high","t":36036.702,"title":"Higher in the picture","detail":"A second shape moves left and upward at the same time. Apparent height alone cannot establish which aircraft flew higher.","ref":"hoboken"},
 {"id":"watch","t":36480.0,"title":"Reports from above","detail":"Aviation reports at 10:04, 10:08, 10:15 and 10:22 described concern about the North Tower. This observation arc is illustrative.","ref":"commission"},
 {"id":"river-late","t":36528.6298,"title":"Later rightward pass","detail":"A small silhouette crosses the skyline from left to right. The film has edited transitions before this shot.","ref":"hoboken"},
 {"id":"northeast","t":37678.0,"title":"Watch at the northeast corner","detail":"A crew reported refuelling, returning as the South Tower fell and hovering off the northeast corner of the North Tower. This is a possible hover point.","ref":"pilots"},
 {"id":"abc-n","t":37696.0,"title":"Above the rooftops","detail":"The extended view follows the column after the North Tower falls. The image zooms out. The lens change alone cannot establish a retreat.","ref":"N2"},
 {"id":"cbs-n","t":37696.0,"title":"North Tower from the south","detail":"The camera looks back over the southern skyline. This is a separate observation from the South Tower view.","ref":"N36"},
 {"id":"pix-n","t":37696.0,"title":"Across the Hudson","detail":"The camera calibration places the WPIX sight line west of the site. It gives no registration number or precise distance.","ref":"N179"},
 {"id":"nbc-n","t":37713.0,"title":"Looking south along the river","detail":"The wide view includes the Hudson shoreline and piers. These constrain the general side of the site, without fixing the helicopter’s position.","ref":"R5583"},
 {"id":"northeast","t":37967.0,"title":"Medical standby","detail":"After the second collapse the crew remained available for medical calls before returning for fuel. The precise holding position and duration are unknown.","ref":"pilots"},
 {"id":"garden","t":48600.0,"title":"Looking toward WTC 7","detail":"The archive labels this aerial sequence around 13:30. That label may describe the broadcast. Recording time and the path south of the building are uncertain.","ref":"R5071"},
 {"id":"guard","t":52172.0,"title":"Afternoon survey","detail":"A Guard photograph confirms an afternoon UH-60 survey. The clock placement here is illustrative. Neither a precise flight time nor this arc is established.","ref":"guard"},
]};

/* Air traffic. A sight line constrains an angle, not a unit ID or a GPS position.
   Local metres and seconds. The scene, links and inspector use the same poses. */
((U)=>{
'use strict';
const {paths,cues}=U.airBook,byId=new Map(),saturate=v=>Math.max(0,Math.min(v,1)),step=q=>saturate(q)**2*(3-2*saturate(q));
const tau=2*Math.PI,unwrap=(a,b)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a));
const diff=(a,b,k)=>(b[k]-a[k])/(b[0]-a[0]);
function prepare(p){
 const rows=p.pts.map(row=>row.slice()),end=rows.length-1;
 let prev;
 for(let i=0;i<=end;i++){
  const a=rows[Math.max(0,i-1)],b=rows[Math.min(i+1,end)],m=rows[i];
  const vx=diff(a,b,1),vy=diff(a,b,2),speed=Math.hypot(vx,vy),fly=Math.atan2(vy,vx),look=Math.atan2(-48-m[2],32-m[1])+(p.crew==='news'?.96:p.livery===2?-.85:.784);
  // Helicopters can hold a side-on view while hovering. Avoid a flip as ground speed passes zero.
  const course=prev==null?fly:unwrap(prev,fly),nose=prev==null?unwrap(fly,look):unwrap(prev,look);
  let q=p.crew==='seen'?1:step((speed-3)/16);
  let theta=nose+(unwrap(nose,course)-nose)*q;
  if(prev!=null){
   const limit=Math.min(2.85,.43*(m[0]-rows[i-1][0]));
   theta=prev+Math.min(limit,Math.max(-limit,unwrap(prev,theta)-prev))
  }
  m.push(theta);prev=theta
 }
 const slopes=rows.map((m,i)=>{
  const a=rows[i-1],b=rows[i+1],v=[1];
  for(let k=1;k<5;k++){
   if(!a||!b){v.push(diff(a||m,b||m,k));continue}
   const l=m[0]-a[0],r=b[0]-m[0],v0=diff(a,m,k),v1=diff(m,b,k);
   v.push((r*v0+l*v1)/(l+r))
  }
  return v
 });
 const path={...p,end:p.t+rows[end][0],rows,slopes};
 byId.set(p.id,path);return path
}
const tracks=paths.map(prepare);
function at(p,t){
 let a=p.rows,v=p.slopes,i=0,n=a.length-1,s=t-p.t;
 while(i+1<n&&s>a[i+1][0])i++;
 const span=a[i+1][0]-a[i][0],u=saturate((s-a[i][0])/span),L=1-u,w=u*u*(3-2*u),pt=[],vel=[];
 for(let k=1;k<=4;k++){
  const travel=a[i+1][k]-a[i][k],left=v[i][k],right=v[i+1][k];
  pt.push(a[i][k]+w*travel+span*L*u*(L*left-u*right));
  vel.push(6*u*L*travel/span+L*(1-3*u)*left+u*(3*u-2)*right)
 }
 return {pt,vel}
}
function evaluate(id,t){
 const p=typeof id==='string'?byId.get(id):id;
 if(!p||!Number.isFinite(t)||t<p.t||t>p.end)return null;
 const k=at(p,t),a=Math.max(t-1.15,p.t),b=Math.min(t+1.15,p.end),l=at(p,a),r=at(p,b);
 const [x,y,z,yaw]=k.pt,[vx,vy,vz]=k.vel,ax=(r.vel[0]-l.vel[0])/(b-a),ay=(r.vel[1]-l.vel[1])/(b-a);
 const sn=Math.sin(yaw),co=Math.cos(yaw);
 const bank=Math.atan2(ax*sn-ay*co,9.81),tilt=Math.atan2(.48*(ax*co+ay*sn),9.81)+.00225*(vx*co+vy*sn)-.013*vz;
 return {id:p.id,point:[x,y,z],v:[vx,vy,vz],yaw,bank:.50*Math.tanh(bank/.5),tilt:.24*Math.tanh(tilt/.24),speed:Math.hypot(vx,vy),opacity:step(Math.min(t-p.t,p.end-t)/(p.crew==='seen'?.35:2.3))}
}
function members(t,mode=''){
 return tracks.filter(p=>(mode==='edit'?p.edit:!p.edit&&(!p.broad||mode==='survey'))&&t>=p.t&&t<=p.end)
}
const riverEye=[-2428.51783,2273.94774,9.89335];
function fromRiver(target=[0,0,206],fov=15){
 const dx=riverEye[0]-target[0],dy=riverEye[1]-target[1],dz=riverEye[2]-target[2];
 return [...target,Math.atan2(dx,dy)*360/tau,Math.atan2(dz,Math.hypot(dx,dy))*360/tau,2*Math.hypot(dx,dy,dz)*Math.tan(fov*tau/720),fov]
}
function framing(q,style,layout=1){
 // Correct for the portrait compensation used by the orbit tool. For
 // an onboard view the observer must stay with the airframe.
 const aspect=Math.max(1,layout);

 const [x,y,z]=q.point,r=Math.hypot(x-25,y+40),az=Math.atan2(x-25,y+40)*360/tau,el=Math.atan2(z-266,r)*360/tau;
 if(style==='river'){
  const a=fromRiver();a[6]=720/tau*Math.atan(aspect*Math.tan(a[6]*tau/720));return a
 }
 if(style==='aboard'){
  const p=byId.get(q.id),s=(p.t+p.end)*.5;
  const b=s>=37400?[0,0,s<38200?285:80]:s>35500?[66.77,-103.88,265]:[8,-20,342];
  const dx=x-b[0],dy=y-b[1],dz=z-b[2],d=Math.hypot(dx,dy,dz);
  const span=Math.min(549,Math.max(76,d*.745));
  return [...b,Math.atan2(dx,dy)*360/tau,Math.atan2(dz,Math.hypot(dx,dy))*360/tau,span,Math.min(133,720/tau*Math.atan(aspect*span/(2*d)))]
 }
 if(style==='wide'){
  const scale=Math.min(1800,Math.max(420,r*.88)),weight=Math.max(.5,1-760/r);
  return [25+weight*(x-25),-40+weight*(y+40),260+(z-260)*weight,az+53,18,scale,26]
 }
 // Looking past the aircraft towards the site. Retain the model's ordinary orbit and zoom.
 return [x,y,z,az+(r>1300?1.2:5),Math.min(22,Math.max(-5,el*.63)),r>1300?23:19.5,r>1300?10:23]
}
function makeAirTraffic(ctx){
 const {scene,camera}=ctx,models=new Map(),pool=new Map(),visible=[];
 const root=new U.T.Group();root.name='Air traffic · estimated';scene.add(root);
 function update(t,o){
  for(const m of visible)m.group.visible=false;
  visible.length=0;
  root.visible=!!o.helicopters&&!o.isolate&&!o.peopleOnly&&!o.section&&!o.line&&!o.framing&&!o.slice&&!o.floorDisplay&&!ctx.steelStudy&&!ctx.deckCut;
  if(!root.visible)return;
  let time=t;
  const mode=o.flightStudy||'';
  if(mode==='edit')time=o.flightClip;
  if(!Number.isFinite(time))return;
  for(const p of members(time,mode)){
   const q=evaluate(p,time),[x,y,z]=q.point,cam=camera.position,d=Math.hypot(x-cam.x,y-cam.y,z-cam.z);
   if(d<3||(p.id===o.aboardAircraft&&d<26)||d>camera.far+12||q.opacity<.015)continue;
   let m=models.get(p.id);
   if(!m){
    m=U.airCraft.make(p,ctx,pool);
    models.set(p.id,m);root.add(m.group)
   }
   const pixels=12/(2*Math.max(1,d)*Math.tan(camera.fov*tau/720))*ctx.renderer.domElement.height;
   m.pose(q,time,pixels);m.group.visible=true;visible.push(m)
  }
 }
 return {update,root,models,visible}
}
U.airTracks={tracks,byId,cues,at:evaluate,members,fromRiver,framing};
U.makeAirTraffic=makeAirTraffic
})(SiteStudy);

/* This guide uses the same positions as Replay. The graph measures screen angle only. */
((U)=>{
'use strict';
const T=U.airTracks,$=k=>document.getElementById(k),E=T.cues.map((c,i)=>({...c,i,p:T.byId.get(c.id)})),P=$('plot');
const h=n=>String(Math.floor(n)).padStart(2,'0'),stamp=(u,edit=false)=>(edit?'':h(u/3600)+':')+h(u/60%60)+':'+h(u%60);
const label=(p,t)=>p.edit?'Clip '+stamp(p.first*1001/30000+t-p.t,true):p.broad?'Afternoon':stamp(t);
const basis={image:'Hoboken sighting',view:'Fitted camera',area:'Illustrative position',account:'Crew account',sector:'General sector',clip:'Clip clock only'};
let active,legs,dot,arrow,scale,extent;
const round=x=>Math.round(x*100)/100,path=pts=>pts.map(([x,y],i)=>(i?'L':'M')+round(x)+' '+round(y)).join(' ');
const K=Array.from({length:151},(_,i)=>i/150);
const samples=p=>K.map(u=>T.at(p,Math.min(p.end,p.t+u*(p.end-p.t))).point);
const project=(x,y)=>[280+(x-31)*scale,187-(y+53)*scale];
function map(p){
 const route=samples(p),R=Math.max(...route.map(([x,y])=>Math.hypot(x-31,y+53)));
 const grid=[100,250,500,1000,2000,3000].find(x=>x>=R/3.7)||4000;
 scale=Math.min(155/Math.max(235,...route.map(v=>Math.abs(v[1]+53))),249/Math.max(294,...route.map(v=>Math.abs(v[0]-31))));
 const r=(i,j)=>'<path d="M'+i+' 17V357M10 '+j+'H550" stroke="#31505a" opacity=".6"/>';
 let s='';
 for(let i=-30;i<=30;i++){
  const v=scale*grid*i;
  if(Math.abs(v)<270)s+=r(round(280+v),round(187+v))
 }
 for(const [x,y,name] of [[0,0,'WTC 1'],[66.77,-103.88,'WTC 2']]){
  const [X,Y]=project(x,y),w=Math.max(4,63*scale);
  s+='<rect x="'+(X-.5*w)+'" y="'+(Y-.5*w)+'" width="'+w+'" height="'+w+'" rx="1" fill="#72949a" stroke="#b8d0d4"/>';
  if(scale>.115)s+='<text class="major" x="'+(X+w*.52+6)+'" y="'+(Y+4)+'">'+name+'</text>'
 }
 if(scale<=.115)s+='<text x="298" y="193" class="major">WTC</text>';
 s+='<path d="M33 53V20m-5 9 5-9 5 9" fill="none" stroke="#cadadd" stroke-width="1.7"/><text x="22" y="73">N</text>';
 s+='<path d="M26 343v7h'+(scale*grid)+'v-7" stroke="#c6dfdb" stroke-width="2" fill="none"/><text x="26" y="334">'+grid+' m</text>';
 const a=route.map(v=>project(v[0],v[1])),b=path(a);
 s+='<path d="'+b+'" fill="none" stroke="#8bcdbd" stroke-opacity=".55" stroke-width="2.2" stroke-dasharray="5 4"/>';
 s+='<path id="leg" stroke="#8fe9d0" stroke-width="3" fill="none" stroke-linecap="round"/>';
 s+='<circle cx="'+a[0][0]+'" cy="'+a[0][1]+'" r="4" fill="#e6eff0"/>';
 s+='<g id="dot"><circle r="12" fill="#142e38" stroke="#ffcb7d" stroke-width="1.9"/><path fill="#ffcb7d" d="M8 0L-5 -5 -3 0 -5 5Z"/></g>';
 P.innerHTML=s;legs=a;arrow=$('leg');dot=$('dot');extent=p.end-p.t;
 $('plotName').textContent=p.crew==='seen'?'Assumed depth':'Model position';
 $('legend').textContent='Tower grid · plan north up';
 P.setAttribute('aria-label','Plan of the estimated route for '+p.label+' relative to the World Trade Center')
}
function seek(u){
 const c=active,p=c.p,t=Math.min(p.end,p.t+u),v=T.at(p,t),[x,y]=project(...v.point);
 $('scrub').value=u;
 $('stamp').textContent=p.broad?stamp(u,true)+' elapsed':label(p,t);
 $('unit').textContent=p.edit?'Time unknown':p.broad?'Illustrative only':'New York time';
 $('scrub').setAttribute('aria-valuetext',$('stamp').textContent);
 arrow.setAttribute('d',path([...legs.slice(0,Math.floor((legs.length-1)*u/extent)+1),[x,y]]));
 dot.setAttribute('transform','translate('+round(x)+' '+round(y)+') rotate('+(-v.yaw*180/Math.PI)+')');
 const v0='../index.html#air='+p.id+'&cue='+c.i+'&'+(p.edit?'offset='+u.toFixed(3):'t='+t.toFixed(3));
 $('follow').href=v0+'&seat=follow';$('aboard').href=v0+'&seat=aboard';
}
const references={commission:['police','Aviation reports'],pilots:['police','Pilot interviews'],radio:['broadcast','WCBS Newsradio 880'],wabc:['broadcast','NewsCopter 7'],guard:['afternoon','Guard photograph'],hoboken:['hoboken','See the seven passes']};
function show(i,push=true){
 const c=E[(i+E.length)%E.length],p=c.p;active=c;
 $('event').value=c.i;
 $('kind').textContent=basis[p.source];$('series').textContent=(c.i+1)+' / '+E.length;
 $('name').textContent=p.label;$('why').textContent=c.detail;
 const [id,text]=references[c.ref]||['broadcast-film','Camera archive · '+c.ref];
 $('basis').innerHTML='<a href="#'+id+'">'+text+' ↓</a>';
 $('start').textContent=p.broad?'Start':label(p,p.t);$('end').textContent=p.broad?'End':label(p,p.end);
 $('scrub').max=(p.end-p.t).toFixed(4);
 map(p);seek(c.t-p.t);
 document.querySelectorAll('#plates a').forEach(a=>a.setAttribute('aria-current',String(a.dataset.pass===c.id)));
 if(push)history.replaceState(null,'','#'+c.id+'-'+c.i)
}
for(const c of E)$('event').add(new Option(label(c.p,c.t)+' · '+c.title,c.i));
$('prev').onclick=()=>show(active.i-1);$('next').onclick=()=>show(active.i+1);
$('event').onchange=e=>show(Number(e.target.value));
$('scrub').oninput=e=>seek(Number(e.target.value));
function image([x,y,z]){
 const X=x+2428.51783321,Y=y-2273.94774411,Z=z-9.89335494,a=-46.882635*Math.PI/180,e=-6.97641*Math.PI/180;
 const d=X*Math.sin(a)+Y*Math.cos(a),r=-d*Math.cos(e)-Z*Math.sin(e);
 return [317+1811*(-Math.cos(a)*X+Math.sin(a)*Y)/r,96-1811*(Z*Math.cos(e)-d*Math.sin(e))/r]
}
for(const p of T.tracks.filter(k=>k.crew==='seen')){
 const c=E.find(v=>v.p===p),a=document.createElement('a'),route=samples(p).map(image),b=route[0],e=route.at(-1);
 a.dataset.pass=p.id;a.href='#'+p.id;
 a.innerHTML='<b>'+p.sequence+' · '+c.title+'</b><svg viewBox="0 0 640 320" role="img" aria-label="Motion in the upper part of the Hoboken image"><path d="M0 96H640M317 0V320" fill="none" stroke="#547580" stroke-width="2" stroke-dasharray="9 8"/><path d="M301 320V96H333V320" fill="#456069"/><path d="'+path(route)+'" stroke="#8ce5ce" stroke-width="7" fill="none"/><circle cx="'+b[0]+'" cy="'+b[1]+'" r="9" fill="#fafafa"/><circle cx="'+e[0]+'" cy="'+e[1]+'" r="11" fill="#ffd186"/></svg><small>f '+p.first+' – '+p.last+'<br>'+stamp(p.first*1001/30000,true)+' – '+stamp(p.last*1001/30000,true)+' · '+(p.edit?'clip only':'synced')+'</small>';
 a.onclick=event=>{event.preventDefault();show(c.i);$('navigator').scrollIntoView({block:'start'});$('event').focus({preventScroll:true})};
 $('plates').append(a)
}
function route(){
 const key=location.hash.slice(1),c=E.find(v=>v.id===key||v.id+'-'+v.i===key);
 if(c||!active)show(c?c.i:1,false)
}
route();addEventListener('hashchange',route)
})(window.SiteStudy);
