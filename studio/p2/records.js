// P11 · Longitudinal half sections in metres. The three rails determine the
// shoulder, centre and wing continuously. Cosmetic relief never defines an arch.
export function registerRecords(model){
 const kit={record:true,sculpted:true,poster:true,mid:true,round:true,spokes:10,
  rearRadius:.368,rearArch:.403,rearWidth:.344,rearAxle:.841}
 model('alsace16','Molsheim 16','Gran turismo francés','166edb 10214b ccd1dc bd1f35','AL1616',
  [-2.231,2.231,1.204,.348,.275,.812,.119],[-1.408,1.302],
  [[-2.231,.836,.788,.786],[-2.144,.878,.832,.84],[-1.944,.962,.874,.921],[-1.643,.996,.896,.988],[-1.408,.999,.888,.995],[-1.053,.979,.872,.963],[-.71,.942,.861,.904],[-.218,.909,.854,.866],[.372,.912,.841,.853],[.872,.937,.806,.895],[1.292,.963,.764,.944],[1.583,.952,.717,.892],[1.842,.937,.656,.788],[2.016,.905,.598,.684],[2.15,.865,.539,.581],[2.231,.837,.478,.499]],
  [-1.876,.984,.781,-.834,.286,.62,.073,.079],
  {...kit,description:'Dos tonos de azul, doble toma alta y cuatro pilotos circulares. Dieciséis cilindros y tracción integral.',
   arc:.052,blackTop:true,spokes:12,bank:[16,.77],rearAxle:.825,plateY:.466,outletY:.248,outletX:.023,tip:[.142,.151]})
 model('zeta-c','Modena Z','Biplaza de carbono','fff5df 181a24 323142 e22039','ZETA05',
  [-2.2175,2.2175,1.158,.341,.269,.824,.094],[-1.433,1.297],
  [[-2.2175,.872,.731,.758],[-2.105,.922,.81,.822],[-1.898,.995,.842,.887],[-1.561,1.025,.855,.958],[-1.342,1.027,.846,.955],[-.965,.967,.796,.872],[-.571,.881,.76,.772],[-.061,.854,.753,.746],[.38,.875,.762,.784],[.805,.942,.733,.871],[1.28,.997,.66,.943],[1.497,.991,.607,.909],[1.757,.97,.535,.809],[1.956,.923,.461,.666],[2.112,.887,.396,.526],[2.2175,.841,.342,.405]],
  [-1.708,1.085,.737,-.554,.23,.537,.095,.066],
  {...kit,description:'Cúpula adelantada, tres proyectores por aleta y cuatro escapes agrupados bajo el ala de carbono.',
   arc:.053,blackTop:true,pairs:true,spokes:10,bank:[12,.87],rearAxle:.856,rearArch:.413,plateY:.357,outletY:.557,outletX:.062,tip:[.154,.154]})
 model('iska','Iska RS','Hipercoche sueco','ff791b 20212e 241f29 7be4ed','ISKA09',
  [-2.313,2.313,1.21,.35,.27,.835,.098],[-1.456,1.244],
  [[-2.313,.838,.718,.708],[-2.205,.878,.77,.758],[-1.988,.96,.847,.854],[-1.657,1.006,.883,.95],[-1.427,1.015,.88,.969],[-1.105,1.004,.853,.926],[-.738,.949,.813,.849],[-.32,.89,.781,.796],[.21,.889,.758,.81],[.717,.933,.748,.882],[1.222,.992,.709,.935],[1.506,.997,.672,.902],[1.813,.975,.6,.78],[2.058,.924,.509,.63],[2.212,.895,.418,.482],[2.313,.853,.346,.371]],
  [-1.829,1.17,.799,-.625,.32,.57,.096,.069],
  {...kit,description:'Visera envolvente, conducto frontal encastrado, canal de techo y ala alta de doble cuello de cisne.',
   arc:.05,spokes:5,bank:[8,.92],rearRadius:.38,rearArch:.414,plateY:.482,outletY:.25,outletX:.023,tip:[.17,.172]})
 model('serpe','Serpe 12','V12 de Sant’Agata','12bcb1 191d29 b98a4a ecb961','SRP012',
  [-2.4715,2.4715,1.136,.342,.269,.829,.098],[-1.411,1.289],
  [[-2.4715,.88,.725,.734],[-2.378,.926,.782,.775],[-2.187,.983,.822,.83],[-1.745,1.018,.855,.917],[-1.411,1.049,.857,.945],[-1.069,1.024,.844,.901],[-.686,.979,.81,.831],[-.13,.915,.776,.784],[.46,.913,.752,.806],[.912,.958,.723,.875],[1.26,.987,.676,.92],[1.567,.992,.623,.883],[1.844,.979,.559,.771],[2.123,.952,.48,.621],[2.329,.916,.414,.492],[2.4715,.872,.367,.403]],
  [-1.863,1.193,.779,-.656,.132,.59,.036,.044],
  {...kit,description:'Capó en cuña, ópticas en Y, conductos laterales dorados y dos salidas altas entre los pilotos.',
   arc:.027,spokes:14,pairs:true,bank:[12,.97],rearAxle:.866,plateY:.351,outletY:.557,outletX:.252,tip:[.155,.185]})
}
