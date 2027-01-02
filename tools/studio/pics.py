from sheet import *
C=[('TOMMY NOW',INK),('NORMAL PERSON',BLUE),('OVERLAY',INK)]
o,d,g=sheet('',"s1/%s_t.png","s1/%s_m.png",C,["Same height (1.68 m). His arms are held out at 45 degrees","and his shoulders are square and puffed up."]); o.save('1_standing.jpg',quality=93)
C[0]=('BODY, NO SHIRTS',INK)
o,d,g=sheet('',"s2/%s_tb.png","s1/%s_m.png",C,["Arms 25% too short, legs 10% too short, body 18% too long.","There are holes in the shoulders and upper arms: it isn't a whole body."])
for y,s,c in ((.82,'his fingertips',RED),(.655,'normal fingertips',BLUE)):
    yy=Y(y,g,0); x0,x1=g[0]*2-150,g[0]*3-130
    for x in range(x0,x1,22): d.line((x,yy,x+12,yy),fill=c,width=4)
    text(d,x0,yy-42,s,F(30),c,'la')
o.save('2_body.jpg',quality=93); print(o.size)
