// Parallel projection of two triangular faces. The hinge runs along the positive x-axis.
function hingeFigure(degrees) {
  const radians = degrees * Math.PI / 180;
  const i = [-2.25, 0, 0], j = [2.25, 0, 0];
  const k = [-0.44, 2.25, 0], l = [0.60, 2.12 * Math.cos(radians), 2.12 * Math.sin(radians)];
  const projection = ([x,y,z]) => [318 + 126*(0.80*x-0.55*y), 175 + 72*(0.30*x+0.51*y-0.84*z)];
  const coord = p => projection(p).map(n=>n.toFixed(2)).join(',');
  const blend = (a,b,t) => a.map((v,n)=>v+(b[n]-v)*t);
  const line = (a,b,extra='') => '<path d="M'+coord(a)+' L'+coord(b)+'" '+extra+'/>';
  const poly = a => a.map(coord).join(' ');
  function face(a,b,c,fill,edge) {
    let s='<polygon points="'+poly([a,b,c])+'" fill="url(#'+fill+')" stroke="'+edge+'" stroke-width="1.4"/><g fill="none" stroke="'+edge+'" stroke-opacity=".32" stroke-width=".65">';
    for(let n=1;n<15;n++) {
      const t=n/15;
      s+=line(blend(a,b,t),blend(a,c,t))+line(blend(b,a,t),blend(b,c,t))+line(blend(c,a,t),blend(c,b,t));
    }
    return s+'</g>';
  }
  // Draw the triangle closest to the camera last. The other two faces are deliberately absent.
  const first = face(i,j,k,'mintFace','#a2f8df'), second = face(i,j,l,'tealFace','#9fe8ee');
  let s=degrees <= 180 ? first+second : second+first;
  s+='<g fill="none" stroke="#e8fff3" stroke-width="2.6">'+line(i,j)+'</g>';
  const radius=.73, origin=[0,0,0], arc=[];
  for(let n=0;n<=Math.max(2,Math.ceil(degrees/4));n++) {
    const a=radians*n/Math.max(2,Math.ceil(degrees/4));
    arc.push([0,radius*Math.cos(a),radius*Math.sin(a)]);
  }
  s+='<polygon points="'+poly([origin,...arc])+'" fill="#ffc986" fill-opacity=".16"/><polyline points="'+poly(arc)+'" fill="none" stroke="#ffcf83" stroke-width="2.6"/>';
  s+='<g stroke="#ffd18e" stroke-width="1.2" stroke-dasharray="3 3">'+line(origin,arc[0])+line(origin,arc[arc.length-1])+'</g>';
  for(const [pt,label,dx,dy] of [[i,'i',-12,-11],[j,'j',12,14],[k,'k',-12,19],[l,'ℓ',9,-12]]) {
    const [x,y]=projection(pt);
    s+='<circle cx="'+x+'" cy="'+y+'" r="9" fill="#9affdf" opacity=".13"/><circle cx="'+x+'" cy="'+y+'" r="4.3" stroke="#ecfff6" stroke-width="1.3" fill="#203f43"/><text x="'+(x+dx)+'" y="'+(y+dy)+'" fill="#e5f8f0" font-family="Georgia,serif" font-style="italic" font-size="19">'+label+'</text>';
  }
  return s;
}
