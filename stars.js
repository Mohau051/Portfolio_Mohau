(() => {
  const canvas = document.querySelector('#stars');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const planet = document.querySelector('.space .planet');
  let width, height, stars, frame, time = 0, last = 0;
  let motion = document.documentElement.dataset.motion === 'on';
  const pointer = { x:0, y:0, active:false, down:false, pulse:0 };
  const offset = { x:0, y:0 };

  function makeStar(rgb, rays = 0) {
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 80;
    const brush = sprite.getContext('2d');
    brush.translate(40,40);
    const glow = brush.createRadialGradient(0,0,0,0,0,40);
    for (const [stop, alpha] of [[0,1],[.095,1],[.17,.45],[.35,.15],[1,0]]) {
      glow.addColorStop(stop,'rgba(' + rgb + ',' + alpha + ')');
    }
    brush.fillStyle = glow;
    brush.fillRect(-40,-40,80,80);
    if (rays) {
      brush.fillStyle = 'rgb(' + rgb + ')';
      brush.beginPath();
      for (let i=0; i<rays; i++) {
        brush.lineTo(0, i%2 ? -29 : -40);
        brush.quadraticCurveTo(1,-2,4,-4);
        brush.rotate(2*Math.PI/rays);
        brush.quadraticCurveTo(-1,-2,0,(i+1)%2 ? -29 : -40);
      }
      brush.fill();
      brush.fillStyle = 'white';
      brush.beginPath();
      brush.arc(0,0,4,0,Math.PI*2);
      brush.fill();
    }
    return sprite;
  }
  const colors = ['210,194,255','255,249,236','153,196,255','239,197,255'];
  const dots = colors.map(c => makeStar(c));
  const glints = colors.map((c,i) => makeStar(c, i === 2 ? 6 : 4));

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const ratio = Math.min(devicePixelRatio || 1, 2, 3200 / Math.max(width, height));
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    let seed = 3456;
    const random = () => ((seed = seed * 16807 % 2147483647) / 2147483647);
    const count = Math.min(2200, Math.round((width+140) * (height+140) / 1250));
    stars = Array.from({length: count}, (_,i) => {
      const bright = i % 24 === 0;
      const depth = bright ? .6 + random()*.4 : random()**2;
      const tint = Math.floor(random() * 4);
      return {
        x: random() * (width + 140) - 70, y: random() * (height + 140) - 70,
        dx:0, dy:0, vx:0, vy:0, depth, bright,
        phase: random()*6.28, speed: .38 + random()*1.4, lift: bright ? 6+random()*13 : depth*3,
        size: bright ? 12 + (width < 720 ? 12 : 19)*random() : 3.4 + 8.5*depth,
        alpha: bright ? .79 + .2*random() : .35 + random()*.59,
        sprite: bright ? glints[tint] : dots[tint]
      };
    });
    requestDraw();
  }

  function drawHole(x,y,energy) {
    ctx.save();
    ctx.translate(x,y);
    ctx.globalAlpha = energy;
    ctx.rotate(-.38);
    const glow = ctx.createRadialGradient(0,0,5,0,0,52);
    glow.addColorStop(0,'#efcfffcc');
    glow.addColorStop(.23,'#b06dff66');
    glow.addColorStop(1,'#6238f000');
    ctx.fillStyle = glow;
    ctx.fillRect(-52,-52,104,104);
    for (let i=0; i<9; i++) {
      const a = time*(1.8+i*.17)+i*2.4;
      ctx.beginPath();
      ctx.ellipse(0,0,18+i*2,5+i*.62,0,a,a+2.6);
      ctx.strokeStyle = i%3 ? '#ae91ff9c' : '#ffcec2';
      ctx.lineWidth = i%2 ? .8 : 1.4;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0,0,11,0,Math.PI*2);
    ctx.fillStyle = '#010109';
    ctx.fill();
    ctx.strokeStyle = '#fff4ee';
    ctx.lineWidth = 1.35;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0,0,23,6,0,0,Math.PI);
    ctx.strokeStyle = '#ffdccb';
    ctx.stroke();
    ctx.restore();
  }

  function requestDraw() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(draw);
  }
  function draw(now) {
    frame = 0;
    const delta = Math.min(45, now-last);
    if (motion && delta < 15) return requestDraw();
    last = now;
    const dt = delta/1000;
    const rect = planet.getBoundingClientRect();
    const cx = rect.left + rect.width/2, cy = rect.top + rect.height/2, r = rect.width/5.3;
    const dim = 1 - Math.min(window.scrollY / height, 1) * .55;
    const reach = Math.min(190,width*.31);
    if (motion) {
      time += dt;
      pointer.pulse = Math.max(0,pointer.pulse-dt*2);
      const ease = 1 - Math.exp(-delta / 165);
      offset.x += ((pointer.active ? pointer.x / width - .5 : 0) * 80 - offset.x) * ease;
      offset.y += ((pointer.active ? pointer.y / height - .5 : 0) * 60 - offset.y) * ease;
    }
    ctx.clearRect(0, 0, width, height);
    for (const star of stars) {
      const d = .12 + star.depth * .88;
      const pulse = Math.sin(time*star.speed + star.phase);
      const homeX = star.x + d * (offset.x + (star.bright ? 22 : 8)*pulse);
      const homeY = star.y + d * (offset.y + 7*Math.cos(time*.48 + star.phase));
      let near = 0;
      if (motion) {
        star.y -= dt*star.lift;
        if (star.y < -70) star.y += height+140;
        const dx = homeX + star.dx - pointer.x, dy = homeY + star.dy - pointer.y;
        const dist = Math.max(.1,Math.sqrt(dx*dx+dy*dy));
        const influence = Math.max(0,1-dist/reach);
        // Tangential pull at a distance, a repulsive core, then spring back to the drift path.
        const pull = pointer.active ? influence : 0;
        const burst = Math.max(pointer.pulse, pointer.down ? .72 : 0)*influence;
        near = Math.max(pull,burst);
        const radial = (pull * (dist < 56 ? 3300 : -920) + burst*6300) * (.48+d);
        const spin = pull * 1580 * (.4 + d);
        const damping = Math.exp(-dt*4.7);
        star.vx = damping * (star.vx + ((dx*radial-dy*spin)/dist - star.dx*10)*dt);
        star.vy = damping * (star.vy + ((dy*radial+dx*spin)/dist - star.dy*10)*dt);
        star.dx += star.vx * dt;
        star.dy += star.vy * dt;
      }
      const x = homeX + star.dx, y = homeY + star.dy;
      if (x < -24 || x > width+24 || y < -24 || y > height+24) continue;
      if ((x-cx)**2 + (y-cy)**2 < r*r) continue;
      const behindText = width > 720 ? x < width*.45 : y < cy-r*1.25;
      const size = star.size * (1 + .93*near + (star.bright ? .15*pulse : 0));
      ctx.globalAlpha = Math.min(1,star.alpha*(.82+.22*pulse) + near*.8) *
        Math.max(dim,near) * (behindText ? (star.bright ? .43 : .58) : 1);
      ctx.drawImage(star.sprite,x-size/2,y-size/2,size,size);
    }
    if (motion && !pointer.control && (pointer.active || pointer.pulse > 0)) {
      drawHole(pointer.x,pointer.y,pointer.active ? 1 : pointer.pulse);
    }
    if (motion) requestDraw();
  }
  function cursorFor(target) {
    pointer.control = !!target?.closest?.('a,button,header,.card,figure,.email');
    document.documentElement.classList.toggle('gravity',motion && pointer.active && !pointer.control);
  }
  function track(event) {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.active = true;
    cursorFor(event.target);
  }
  function release() {
    pointer.active = pointer.down = false;
    document.documentElement.classList.remove('gravity');
  }
  window.addEventListener('pointermove',track,{passive:true});
  window.addEventListener('pointerdown',event => {
    track(event);
    pointer.down = true;
    pointer.pulse = 1;
  },{passive:true});
  window.addEventListener('pointerup',event => {
    pointer.down = false;
    if (event.pointerType !== 'mouse') release();
  });
  window.addEventListener('pointercancel',release);
  document.documentElement.addEventListener('pointerleave',release);
  window.addEventListener('blur',release);
  window.addEventListener('motionchange', () => {
    motion = document.documentElement.dataset.motion === 'on';
    release();
    pointer.pulse = 0;
    requestDraw();
  });
  window.addEventListener('resize',resize);
  window.addEventListener('scroll',() => {
    if (pointer.active) cursorFor(document.elementFromPoint(pointer.x,pointer.y));
    requestDraw();
  },{passive:true});
  document.addEventListener('visibilitychange',requestDraw);
  resize();
})();
