/* Starling Sprint art data. Pixel maps use one palette character per pixel. */
(function () {
window.G = window.G || {};
var palette = {'.':null,k:'#172038',v:'#2b315b',q:'#51457a',p:'#8b5fbf',r:'#e85d75',a:'#ff8a5b',y:'#ffc857',c:'#ffe7a3',w:'#f7f4d5',m:'#b9e8d2',t:'#57c7a3',d:'#209b86',b:'#3976a8',s:'#58b8d8',n:'#9be7e5',f:'#f3a83b',h:'#c96b35',z:'#7d4b3e',l:'#8bc34a',g:'#4e9b45',x:'#d94f70',j:'#6b6f9e',u:'#303b64',W:'#ffffff'};
function fill(w,h,ch){var a=[],r='',i;for(i=0;i<w;i++)r+=ch;for(i=0;i<h;i++)a.push(r);return a;}
function map(rows){return rows;}
function rounded(w,h,base,edge,hi){var a=[],y,x,row,cy,cx,dx,dy,inside;cx=(w-1)/2;cy=(h-1)/2;for(y=0;y<h;y++){row='';for(x=0;x<w;x++){dx=(x-cx)/(w*.48);dy=(y-cy)/(h*.48);inside=dx*dx+dy*dy<1;row+=inside?(y<Math.floor(h*.35)&&x%7<4?hi:(y===0||x===0||x===w-1||y===h-1?edge:base)):'.';}a.push(row);}return a;}
function makeHills(w,h,base,edge,hi){var a=[],y,x,row,top,depth;for(y=0;y<h;y++){row='';for(x=0;x<w;x++){top=Math.floor(h*.62- Math.sin(x*.075)*h*.22- Math.sin(x*.021)*h*.12);depth=y-top;row+=depth<0?'.':(depth===0?edge:(depth<3&&x%9<5?hi:base));}a.push(row);}return a;}
function flagArt(flagColor,glow){var a=fill(16,48,'.'),y,x;for(y=0;y<48;y++){for(x=7;x<9;x++)a[y]=a[y].substring(0,x)+(y<43?'k':'z')+a[y].substring(x+1);}for(y=4;y<16;y++){for(x=1;x<9;x++)if(x+y<13)a[y]=a[y].substring(0,x)+flagColor+a[y].substring(x+1);}for(y=43;y<46;y++)for(x=4;x<13;x++)a[y]=a[y].substring(0,x)+'k'+a[y].substring(x+1);if(glow)a[5]=a[5].replace(/\./g,glow);return a;}
var blank=fill(16,16,'.');
var playerIdle=map(['................','....kkkkkk......','...kttttttk.....','..kttttttttk....','..ktttyyttk.....','..kttttttttk....','.krrttttttrrk...','.krrrrrrrrrrk...','..kttddddttk....','..ktddddddtk....','...kttttttk.....','....kkkkkk......','....kk..kk......','....yy..yy......','................','................']);
var playerRun=map(['................','....kkkkkk......','...kttttttk.....','..ktttyyttk.....','.kttttttttttk...','krrttttttttrrk..','.krrrrrrrrrrk...','..kttddddttk....','..ktddddddtk....','...kttttttk.....','....kkkkkk......','...kkkkkk.......','...kk..kk.......','...yy..yy.......','................','................']);
var playerRun2=map(['................','....kkkkkk......','...kttttttk.....','..ktttyyttk.....','.kttttttttttk...','krrttttttttrrk..','.krrrrrrrrrrk...','..kttddddttk....','..ktddddddtk....','...kttttttk.....','....kkkkkk......','.....kkkk.......','.....k..k.......','.....y..y.......','................','................']);
var playerJump=map(['....kkkkkk......','...kttttttk.....','..ktttyyttk.....','.kttttttttttk...','krrttttttttrrk..','.krrrrrrrrrrk...','..kttddddttk....','..ktddddddtk....','...kttttttk.....','....kkkkkk......','...kk....kk.....','...yy....yy.....','................','................','................','................']);
var playerFall=map(['................','....kkkkkk......','...kttttttk.....','..ktttyyttk.....','.kttttttttttk...','krrttttttttrrk..','.krrrrrrrrrrk...','..kttddddttk....','..ktddddddtk....','...kttttttk.....','....kkkkkk......','...kk....kk.....','..kyy....yy.....','................','................','................']);
var hurt=map(['................','....kkkkkk......','...kWWWWWWk.....','..kWWWWWWWWk....','..kWWWWWWWWk....','.kWWWWWWWWWWk...','kWWWWWWWWWWWWk..','.kWWWWWWWWWWk...','..kWWddddWWk....','..kWddddddWk....','...kWWWWWWk.....','....kkkkkk......','....kk..kk......','....yy..yy......','................','................']);
var ground=fill(16,16,'z'); ground[0]='gggggggggggggggg'; ground[15]='gggggggggggggggg';
var groundTop=fill(16,16,'z'); groundTop[0]='gggggggggggggggg'; groundTop[1]='llllllllllllllll'; groundTop[2]='gggggggggggggggg'; groundTop[15]='gggggggggggggggg';
var brick=fill(16,16,'h'); brick[0]='kkkkkkkkkkkkkkkk'; brick[7]='kkkkkkkkkkkkkkkk'; brick[15]='kkkkkkkkkkkkkkkk';
var bonus=fill(16,16,'f'); bonus[0]='kkkkkkkkkkkkkkkk'; bonus[15]='kkkkkkkkkkkkkkkk';
var used=fill(16,16,'q'); used[0]='kkkkkkkkkkkkkkkk'; used[15]='kkkkkkkkkkkkkkkk';
var spikes=map(['................','................','................','................','................','........x.......','.......xxx......','......xxxxx.....','.....xxxxxxx....','....xxxxxxxxx...','...xxxxxxxxxxx..','..xxxxxxxxxxxxx.','.xxxxxxxxxxxxxxx','kkkkkkkkkkkkkkkk','kkkkkkkkkkkkkkkk','................']);
var coinA=map(['................','................','......kyy.......','.....kyffy......','....kyffffy.....','....yfffffy.....','.....yffy.......','......yy........','................','................','................','................','................','................','................','................']);
var coinB=map(['................','................','.......y........','......kyy.......','.....kyffy......','......kyy.......','.......y........','................','................','................','................','................','................','................','................','................']);
var moss=map(['................','.....kkkkkk.....','....kllllllk....','...kllgllgllk...','...kllllllllk...','..kllllllllllk..','..kllkllllkllk..','..kllllllllllk..','...kkkkkkkkkk...','...kk......kk...','..kzz......zzk..','................','................','................','................','................']);
var breeze=map(['.....kkkkkk.....','...kssnnnnssk...','..kssnnnnnnssk..','.kssnnkkkknnssk.','kssnnkkkkkknnssk','..kssnnnnnnssk..','...kssnnnnssk...','.....krrrrk.....','................','................','................','................','................','................','................','................']);
var prickle=map(['......kkkk......','.....kxxxxk.....','....kxxxxxxk....','...kxxkxxkxxk...','..kxxxxxxxxxxk..','..kxxkxxxxkxxk..','..kxxxxxxxxxxk..','.kxxxxxxxxxxxxk.','kkkkkkkkkkkkkkkk','...kk..kk..kk...','...kk..kk..kk...','................','................','................','................','................']);
var coinSpark=map(['................','.......y........','......yyy.......','...y..yyy..y....','......yyy.......','.......y........','................','................','................','................','................','................','................','................','................','................']);
var dust=map(['................','................','................','................','................','................','................','.....mm.........','....mmmm........','...mmmmmm.......','................','................','................','................','................','................']);
var heart=map(['........','..kkk...','.krrrk..','krrrrrk.','krrrrrk.','.krrrk..','..krk...','...k....']);
var emptyHeart=map(['........','..kkk...','.kqqqk..','kqqqqqk.','kqqqqqk.','.kqqqk..','..kqk...','...k....']);
var platform=fill(48,8,'m');
var smallCloud=rounded(32,8,'w','c','W'), bigCloud=rounded(64,8,'w','c','W'), bush=rounded(16,8,'g','k','l');
var sun=rounded(32,10,'y','f','c'), hills=makeHills(128,48,'b','u','s'), nearHills=makeHills(128,48,'g','d','l');
var flag=flagArt('y','c'), checkpoint=flagArt('p','m').slice(0,32), beacon=rounded(32,48,'y','f','c'), logo=fill(32,7,'s'), prompt=fill(8,8,'w');
G.SPRITE_DATA={palette:palette,sprites:{
 player_idle:[playerIdle,playerIdle],player_run:[playerRun,playerIdle,playerRun2,playerIdle],player_jump:[playerJump],player_fall:[playerFall],player_hurt:[hurt,hurt],
 moss_muncher:[moss,moss],breezebit:[breeze,breeze],prickle_pod:[prickle],
 tile_ground:[ground],tile_ground_top:[groundTop],tile_ground_fill:[ground],tile_brick:[brick],tile_bonus_block:[bonus,used],tile_used_block:[used],tile_spikes:[spikes],
 moving_platform:[platform,platform],goal_flag:[flag,flag],checkpoint_inactive:[checkpoint],checkpoint_active:[checkpoint,checkpoint],
 coin_spin:[coinA,coinB,coinA,coinB],dust_puff:[dust,dust,dust],coin_sparkle:[coinSpark,coinSpark,coinSpark],stomp_star:[coinSpark,coinSpark],plus_one:[coinSpark],
 heart_full:[heart],heart_empty:[emptyHeart],pause_icon:[prompt],title_logo:[logo],button_prompt:[prompt],
 sun:[sun],cloud_small:[smallCloud,smallCloud],cloud_large:[bigCloud,bigCloud],hill_far:[hills],hill_near:[nearHills],bush:[bush,bush],bunting:[fill(4,16,'r'),fill(4,16,'y')],beacon_glow:[beacon,beacon]
}};
})();
