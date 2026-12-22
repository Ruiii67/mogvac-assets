var BASE = "%BASE%", FILES = {
	topleft: 'topleft.png',
	alivect: 'alive_ct.png', alivet: 'alive_t.png', aliveskull: 'alive_skull.png',
	teamct: 'team_ct.png', teamt: 'team_t.png',
	weaponplate: 'weapon_plate.png', ammoplate: 'ammo_plate.png',
	hpplate: 'hp_plate.png', hpredplate: 'hp_red.png', armorplate: 'armor_plate.png',
	hpicon: 'hp_icon.png', armoricon: 'armor_icon.png', helmeticon: 'helmet_icon.png',
	killbadge: 'kill_badge.png', winpanelct: 'win_ct.png', winpanelt: 'win_t.png',
	alerticon: 'alert_icon.png', yesvote: 'yesvote.png', novote: 'novote.png',
	defuseicon: 'defuse_icon.png', joinplate: 'fade.png',
	gotvct: 'gotv_ct.png', gotvt: 'gotv_t.png',
	killicon: 'kill_icon.png', killiconhs: 'kill_icon_headshot.png',
	killoutline: 'kill_icon_outline.png', winstar: 'wp18_star.png'};
var C = $.GetContextPanel();
if (C.mvSf && C.mvSf.live) C.mvSf.stop();
var K = C.mvSf = { live: true, C: C, beat: 0, err: [], g: {} };
var rec = new Map(), moves = [], cache = {}, events = [], slots = [];
var FIELDS = ['ArtStamp', 'MvArt', 'TextColor', 'FillColor', 'WashColor', 'WsWash', 'WsColor', 'WsDrop', 'WsLines', 'LastWidth',
'WinStyleStamps', 'WinFactState', 'SpHome', 'SbSwapped', 'SbAt'];
function ok(p) { try { return !!p && p.IsValid(); } catch (e) { return false; } }
function R(p) { var r = rec.get(p); if (!r) { r = { own: false, s: {}, w: {}, c: {} }; rec.set(p, r); } return r; }
function base(k) {
if (k === 'x' || k === 'y') return 'position';
if (/^(vertical|horizontal)Align$/.test(k)) return 'align';
if (k === 'borderRadius') return k;
var m = /^(margin|padding|border|transition|animation|font)[A-Z]/.exec(k);
return m ? m[1] : k;
}
K.sty = function (p) {
var r = R(p);
if (!r.px) r.px = new Proxy({}, {
get: function (t, k) { return p.style[k]; },
set: function (t, k, v) {
var w = r.w[k];
if (w && w[0] === v && p.style[k] === w[1]) return true;  // unchanged: no write, no layout
if (!r.own) { var b = base(k); if (!(b in r.s)) { var was = p.style[b]; r.s[b] = was === undefined ? null : was; } }
p.style[k] = v;
r.w[k] = [v, p.style[k]];
return true;
}
});
return r.px;
};
K.setC = function (p, c, on) {
var r = R(p), was = p.BHasClass(c);
if (!r.own && !(c in r.c)) r.c[c] = was;
if (was !== !!on) p.SetHasClass(c, !!on);
};
K.addC = function (p, c) { K.setC(p, c, true); };
K.remC = function (p, c) { K.setC(p, c, false); };
function where(p) {
var par = p.GetParent(), l = par ? par.Children() : [];
if (!R(p).own) moves.push([p, par, l[l.indexOf(p) + 1] || null]);
}
K.move = function (p, par) { where(p); p.SetParent(par); };
K.before = function (par, a, b) { where(a); R(par);  // so FIELDS are dropped from it too
par.MoveChildBefore(a, b); };
K.find = function (id) {
var c = cache[id];
if (c && (c.p ? ok(c.p) : Date.now() < c.t)) return c.p;
var p = C.FindChildTraverse(id);
cache[id] = { p: p, t: Date.now() + 500 };
return p;
};
K.S = {
GetContextPanel: function () { return C; },
Msg: function () {},
Localize: function (a, b) { return b ? $.Localize(a, b) : $.Localize(a); },
CreatePanel: function (type, par, id, props) {
var p = props ? $.CreatePanel(type, par, id, props) : $.CreatePanel(type, par, id);
R(p).own = true;
if (id) cache[id] = { p: p };
return p;
},
Schedule: function (t, f) { return $.Schedule(t, function () { if (K.live) f(); }); },
CancelScheduled: function (h) { try { $.CancelScheduled(h); } catch (e) {} },
RegisterForUnhandledEvent: function (n, f) {
var h = $.RegisterForUnhandledEvent(n, function () { if (K.live) return f.apply(null, arguments); });
events.push([n, h]);
return h;
},
UnregisterForUnhandledEvent: function (n, h) {
for (var i = 0; i < events.length; i++) if (events[i][1] === h) { events.splice(i, 1); $.UnregisterForUnhandledEvent(n, h); return; }
},
// this build has no UnregisterEventHandler: one permanent handler per panel, that calls the current start's function
RegisterEventHandler: function (n, p, f) {
var k = 'mvEv' + n, had = k in p;
p[k] = f; slots.push([p, k]);
if (!had) $.RegisterEventHandler(n, p, function () { if (p[k]) return p[k].apply(null, arguments); });
}
};
K.ArtUrl = function (t) { return 'raw://' + BASE + (FILES[t] || t); };
var BOX = ['width', 'height', 'horizontalAlign', 'verticalAlign', 'marginLeft', 'marginRight', 'marginTop', 'visibility', 'opacity'];
K.PaintArt = function (p, token, extra) {
if (!p) return false;
var x = extra || {}, label = p.paneltype === 'Label', a = p.MvArt;
if (!ok(a)) {
var host = label ? p.GetParent() : p;
a = p.MvArt = K.S.CreatePanel('Image', host, '', { scaling: x.size === 'contain' ? 'stretch-to-fit-preserve-aspect' : 'stretch' });
a.hittest = false;
a.style.ignoreParentFlow = 'true';
a.style.width = '100%'; a.style.height = '100%';
if (!label && p.paneltype !== 'Image' && host.GetChildCount() > 1) host.MoveChildBefore(a, host.GetChild(0));
if (label) host.MoveChildBefore(a, p);
p.ArtStamp = null;
if (p.paneltype !== 'Image') { K.sty(p).backgroundColor = '#00000000'; K.sty(p).backgroundImage = 'none'; }
}
var s = K.sty(a);
if (label) BOX.forEach(function (k) { var v = p.style[k]; if (v !== null && v !== undefined && v !== '') s[k] = v; });
var stamp = token + '|' + x.size + '|' + x.position + '|' + x.opacity;
if (p.ArtStamp === stamp) return true;
p.ArtStamp = stamp;
a.SetImage(K.ArtUrl(token));
if (label) return true;
var m = /^(\S+) (\S+)$/.exec(x.size || '');
if (m) { s.width = m[1]; s.height = m[2]; }
if (x.position) { s.horizontalAlign = 'center'; s.verticalAlign = x.position === '50% 25%' ? 'top' : 'center'; if (x.position === '50% 25%') s.y = '3.5%'; }
s.opacity = x.opacity || '1.0';
return true;
};
K.stop = function () {
if (!K.live) return;
K.live = false;
var safe = function (f) { try { f(); } catch (e) {} };
events.forEach(function (e) { safe(function () { $.UnregisterForUnhandledEvent(e[0], e[1]); }); });
slots.forEach(function (e) { safe(function () { e[0][e[1]] = null; }); });
for (var i = moves.length - 1; i >= 0; i--) (function (p, par, next) {
if (ok(p) && ok(par)) safe(function () {
if (p.GetParent() !== par) p.SetParent(par);
if (ok(next) && next.GetParent() === par) par.MoveChildBefore(p, next);
else if (par.GetChildCount() > 1 && par.GetChild(par.GetChildCount() - 1) !== p) par.MoveChildAfter(p, par.GetChild(par.GetChildCount() - 1));
});
}).apply(null, moves[i]);
rec.forEach(function (r, p) {
if (!ok(p)) return;
if (r.own) { safe(function () { var q = p.GetParent(); if (!q || !R(q).own) { p.visible = false; p.DeleteAsync(0); } }); return; }
for (var k in r.s) {
// cleared straight from 'collapse', a panel stays hidden
if (k === 'visibility' && r.s[k] === null) safe(function () { p.style[k] = 'visible'; });
try { p.style[k] = r.s[k]; } catch (e) { safe(function () { p.style[k] = null; }); }
}
for (var c in r.c) safe(function () { if (p.BHasClass(c) !== r.c[c]) p.SetHasClass(c, r.c[c]); });
FIELDS.forEach(function (f) { delete p[f]; });
});
// the game puts a weapon's rarity class when it's picked up, with the convar MogVac.lua sets: gone with it
safe(function () {
if (GameInterfaceAPI.GetSettingString('cl_weapon_selection_rarity_color') === '1') return;
[0, 1, 2, 3, 4, 5, 6, 7, 99].forEach(function (n) {
var c = 'weapon-selection-item--rarity-' + n;
C.FindChildTraverse('HudWeaponSelection').FindChildrenWithClassTraverse(c).forEach(function (p) { p.RemoveClass(c); });
});
});
rec = new Map(); moves = []; cache = {};
if (C.mvSf === K) C.mvSf = null;
};
(function watch() {
if (++K.beat > 6) return K.stop();
if (K.beat % 3 === 0) {  // entries of panels the game deleted (killfeed, player icons)
rec.forEach(function (r, p) { if (!ok(p)) rec.delete(p); });
moves = moves.filter(function (m) { return ok(m[0]); });
}
// hud_scaling only scales the game's own containers: same ratio for the plates put on the HUD (drawn for 95%, its default)
try {
var z = parseFloat(K.find('HudBottomCenter').style.uiScale) / 95;
if (z > 0) C.Children().forEach(function (p) { if (rec.has(p) && R(p).own) K.sty(p).uiScale = Math.round(z * 1000) / 10 + '%'; });
} catch (e) {}
K.S.Schedule(1, watch);
})();
return 1;

//#
var K = $.GetContextPanel().mvSf; if (!K || !K.live) return 0;
var S = K.S, contextPanel = K.C, sty = K.sty, addC = K.addC, remC = K.remC, setC = K.setC, move = K.move, before = K.before, find = K.find;
try { (function () {
var Al = {
width: 700,
height: 41,
top: 300,
bg: 'gradient( linear, 0% 0%, 100% 0%, from( #77777700 ), color-stop( 0.20, #00000099 ),'
+ ' color-stop( 0.40, #00000099 ), color-stop( 0.60, #00000099 ),'
+ ' color-stop( 0.80, #00000099 ), to( #00000000 ) )',
fontSize: 32,
textTop: 1,
color: '#FFFFFF',
matchStartColor: '#e10000',
replayColor: '#c9c9c9',
fade: 0.3,
hideDuration: 1.0,
hide: [
{at: 0.00, opacity: '0.65', lit: false},
{at: 0.21, opacity: '1.0', lit: true},
{at: 0.42, opacity: '0.65', lit: false},
{at: 1.00, opacity: '0.0', lit: false},
],
flashBrightness: '2.0',
restBrightness: '1.0',
park: -3000,
};
var AlOwner = find('HudAlerts');
var AlPark = function (owner) {
if (!owner)
return false;
if (owner.BHasClass('alert-parked')) {
var held = true;
try {
var y = sty(owner).y;
if (typeof y === 'string' && y !== '')
held = (y === Al.park + 'px');
} catch (error) {
held = true;
}
if (held)
return false;
}
addC(owner, 'alert-parked');
sty(owner).y = Al.park + 'px';
return true;
};
if (AlOwner)
AlPark(AlOwner);
var AlOld = find('Alert');
if (AlOld)
AlOld.DeleteAsync(0);
var AlBar = S.CreatePanel('Panel', contextPanel, 'Alert');
AlBar.hittest = false;
sty(AlBar).width = Al.width + 'px';
sty(AlBar).height = Al.height + 'px';
sty(AlBar).horizontalAlign = 'center';
sty(AlBar).verticalAlign = 'top';
sty(AlBar).marginTop = Al.top + 'px';
sty(AlBar).backgroundColor = Al.bg;
sty(AlBar).zIndex = '20';
sty(AlBar).opacity = '0.0';
sty(AlBar).brightness = Al.restBrightness;
sty(AlBar).transitionProperty = 'opacity, brightness';
sty(AlBar).transitionDuration = Al.fade + 's, ' + Al.fade + 's';
sty(AlBar).transitionTimingFunction = 'linear';
var AlLabel = S.CreatePanel('Label', AlBar, 'AlertBarText');
AlLabel.hittest = false;
sty(AlLabel).width = '100%';
sty(AlLabel).horizontalAlign = 'center';
sty(AlLabel).verticalAlign = 'center';
sty(AlLabel).marginTop = Al.textTop + 'px';
sty(AlLabel).textAlign = 'center';
sty(AlLabel).fontFamily = 'Stratum2';
sty(AlLabel).fontWeight = 'bold';
sty(AlLabel).fontSize = Al.fontSize + 'px';
sty(AlLabel).letterSpacing = '0px';
sty(AlLabel).color = Al.color;
sty(AlLabel).lineHeight = Al.fontSize + 'px';
sty(AlLabel).textOverflow = 'shrink';
var AlShow = function (label, text) {
var want = String(text).toUpperCase();
if (label.Text === want)
return;
label.Text = want;
label.text = want;
};
var AlDress = function (label, src) {
var wanted = src.BHasClass('MatchStartAlert') ? Al.matchStartColor
: (src.BHasClass('ReplayAlert') ? Al.replayColor : Al.color);
if (label.Color !== wanted) {
label.Color = wanted;
sty(label).color = wanted;
}
var mono = src.BHasClass('MatchAlertTimer');
if (label.Mono !== mono) {
label.Mono = mono;
sty(label).fontFamily = mono ? 'Stratum2 Bold Monodigit' : 'Stratum2';
}
};
var AlHideSerial = (typeof AlHideSerial === 'undefined' ? 0 : AlHideSerial);
var AlLeg = function (bar, mine, span, stop) {
try {
if (mine !== AlHideSerial || !bar || !bar.IsValid())
return;
sty(bar).transitionDuration = span + 's, ' + span + 's';
sty(bar).opacity = stop.opacity;
sty(bar).brightness = stop.lit ? Al.flashBrightness : Al.restBrightness;
} catch (error) {
}
};
var AlPlayHide = function (bar) {
AlHideSerial = AlHideSerial + 1;
var mine = AlHideSerial;
var stops = Al.hide;
AlLeg(bar, mine, 0, stops[0]);
for (var at = 1; at < stops.length; ++at) {
(function (index) {
var from = stops[index - 1];
var stop = stops[index];
var span = (stop.at - from.at) * Al.hideDuration;
S.Schedule(from.at * Al.hideDuration, function () {
AlLeg(bar, mine, span, stop);
});
})(at);
}
};
var AlRaise = function (bar) {
AlHideSerial = AlHideSerial + 1;
sty(bar).transitionDuration = Al.fade + 's, ' + Al.fade + 's';
sty(bar).brightness = Al.restBrightness;
sty(bar).opacity = '1.0';
};
var AlSaidRepark = false;
var AlWatch = function () {
var owner = find('HudAlerts');
if (owner && AlPark(owner) && !AlSaidRepark) {
AlSaidRepark = true;
}
var src = owner ? owner.FindChildTraverse('AlertText') : null;
var bar = find('Alert');
var label = bar ? bar.FindChildTraverse('AlertBarText') : null;
if (!owner || !src || !bar || !label)
return;
var up = (owner.BHasClass('AlertVisible') || owner.BHasClass('FlashAnim'))
&& !owner.BHasClass('HideFlash');
if (up) {
var text = '';
try {
text = src.text || '';
} catch (error) {
text = '';
}
if (!text) {
up = false;
} else {
AlDress(label, src);
AlShow(label, text);
}
}
var state = up ? 'up' : 'down';
if (bar.State === state)
return;
var was = bar.State;
bar.State = state;
if (state === 'up') {
AlRaise(bar);
} else if (was === 'up') {
AlPlayHide(bar);
} else {
return;
}
};
var AlGeneration = (typeof AlGeneration === 'undefined' ? 0 : AlGeneration) + 1;
var AlTick = function (generation) {
if (generation !== AlGeneration)
return;
try {
AlWatch();
} catch (error) {
}
S.Schedule(0.1, function () {
AlTick(generation);
});
};
S.Schedule(0.0, (function (generation) {
return function () {
AlTick(generation);
};
})(AlGeneration));

})(); } catch (e) { K.err.push("alerts: " + e); }
try { (function () {
var AdGeneration = (typeof AdGeneration === 'undefined' ? 0 : AdGeneration) + 1;
var AdOnce = function (panel, marker) {
if (!panel || panel.BHasClass(marker))
return false;
addC(panel, marker);
return true;
};
var AdSet = function (panel, prop, value) {
if (!panel)
return;
try {
sty(panel)[prop] = value;
} catch (error) {
}
};
var AdApply = function () {
var root = find('HudAutoDisconnect');
if (!root)
return;
var container = root.FindChildrenWithClassTraverse('auto-disconnect-container')[0];
if (container && AdOnce(container, 'ad-container')) {
AdSet(container, 'padding', '16px');
AdSet(container, 'backgroundColor', '#000000CC');
AdSet(container, 'borderRadius', '0px');
}
AdSet(root, 'horizontalAlign', 'right');
AdSet(root, 'marginRight', '10px');
var top = root.FindChildTraverse('TopLabel');
if (top && AdOnce(top, 'ad-top')) {
AdSet(top, 'fontFamily', 'Stratum2');
AdSet(top, 'fontWeight', 'medium');
AdSet(top, 'fontSize', '32px');
AdSet(top, 'textAlign', 'center');
AdSet(top, 'padding', '4px');
AdSet(top, 'color', '#ff3d3d');
AdSet(top, 'textShadow', '1px 1px 2px #000000AA');
}
var bottom = root.FindChildTraverse('BottomLabel');
if (bottom && AdOnce(bottom, 'ad-bottom')) {
AdSet(bottom, 'fontFamily', 'Stratum2');
AdSet(bottom, 'fontWeight', 'medium');
AdSet(bottom, 'fontSize', '28px');
AdSet(bottom, 'textAlign', 'center');
AdSet(bottom, 'padding', '4px');
AdSet(bottom, 'color', '#ff3d3d');
AdSet(bottom, 'textShadow', '1px 1px 2px #000000AA');
}
var icon = root.FindChildTraverse('TimerIcon');
if (icon && AdOnce(icon, 'ad-icon'))
AdSet(icon, 'washColor', '#ff3d3d');
};
var AdTick = function (generation) {
if (generation !== AdGeneration)
return;
try {
AdApply();
} catch (error) {
}
S.Schedule(0.5, function () {
AdTick(generation);
});
};
AdTick(AdGeneration);

})(); } catch (e) { K.err.push("autodisconnect: " + e); }
try { (function () {
var Child = function (root, id) {
return root ? root.FindChildTraverse(id) : null;
};
var Paint = function (panel, token, size) {
return K.PaintArt(panel, token, {size: size, opacity: K.g.PlateImgOpacity});
};
K.g.PlateImgOpacity = '1.0';
var PlateHeight = 46;
var PlateWidth = 410;
var PixelGap = 1;
var Dashboard = Child(contextPanel, 'DashboardLabel');
if (Dashboard) {
remC(Dashboard, 'additive');
sty(Dashboard).horizontalAlign = 'left';
sty(Dashboard).verticalAlign = 'top';
sty(Dashboard).marginLeft = PixelGap + 'px';
sty(Dashboard).marginTop = PixelGap + 'px';
sty(Dashboard).width = PlateWidth + 'px';
sty(Dashboard).height = PlateHeight + 'px';
sty(Dashboard).paddingTop = '10px';
sty(Dashboard).paddingLeft = '14px';
sty(Dashboard).textAlign = 'left';
sty(Dashboard).fontFamily = 'Stratum2';
sty(Dashboard).fontWeight = 'bold';
sty(Dashboard).fontSize = '26px';
sty(Dashboard).letterSpacing = '0px';
sty(Dashboard).opacity = '1.0';
Paint(Dashboard, 'topleft');
var RadarRoot = Dashboard.GetParent();
var RadarPanel = Child(contextPanel, 'Radar');
while (RadarRoot && RadarPanel && RadarRoot.GetParent() !== RadarPanel.GetParent())
RadarRoot = RadarRoot.GetParent();
if (RadarRoot && RadarPanel && RadarRoot.GetParent() === RadarPanel.GetParent()) {
before(RadarRoot.GetParent(), RadarRoot, RadarPanel);
sty(RadarPanel).y = (40 + PlateHeight + PixelGap) + 'px';
}
}
for (var alert of contextPanel.FindChildrenWithClassTraverse('AlertText')) {
sty(alert).backgroundColor =
'gradient( linear, 100% 0%, 0% 0%, from( #00000000 ), color-stop( 0.7, #00000077 ), to( #00000077 ) )';
sty(alert).textShadow = '1px 1px 2px #00000055';
sty(alert).fontFamily = 'Stratum2';
sty(alert).fontWeight = 'normal';
sty(alert).fontSize = '21.5px';
sty(alert).letterSpacing = '.43px';
sty(alert).paddingLeft = '28px';
sty(alert).paddingBottom = '0px';
}

})(); } catch (e) { K.err.push("base: " + e); }
try { (function () {
var DamageSize = '200px';
var DamageRoot = find('Damage');
if (DamageRoot) {
try {
sty(DamageRoot).width = DamageSize;
sty(DamageRoot).height = DamageSize;
} catch (error) {
}
var DamageSegments = DamageRoot.FindChildrenWithClassTraverse('Damage__Segment');
for (var DamageAt = 0; DamageAt < DamageSegments.length; ++DamageAt) {
try {
sty(DamageSegments[DamageAt]).clip = 'radial( 50% 50%, 315deg, 90deg )';
} catch (clipError) {
break;
}
}
} else {
}

})(); } catch (e) { K.err.push("damageindicator: " + e); }
try { (function () {
var HiddenIcons = ['NoScopeIcon', 'ThroughSmokeIcon', 'AttackerBlindIcon', 'Domination', 'AttackerInAir', 'Revenge'];
var WeaponIconScale = '75%';
var ExtraIconHeight = '26px';
var NoticeFontSize = '20px';
var NoticeLetterSpacing = '0.2px';
var NoticeTextShadow = '1px 1px 0px #000000';
var NoticeGap = '4px';
var VignetteOpacity = '0.76';
var VignetteHeight = '95%';
var KillerBar = '#000000e6';
var VictimBar = '#a81313ff';
var NoticeRoot = null;
var NoticeWeaponName = function (icon) {
var src = '';
try {
src = String(icon.src || '');
} catch (error) {
return '';
}
if (!src)
return '';
var tail = src.substring(src.lastIndexOf('/') + 1);
tail = tail.replace(/\.(vsvg|vtex|svg|png|vsvg_c|vtex_c)$/i, '');
return tail;
};
var StyleOneNotice = function (notice, force) {
var isKiller = notice.BHasClass('DeathNotice_Killer');
var isVictim = notice.BHasClass('DeathNotice_Victim');
var marker = isKiller ? 'killer' : (isVictim ? 'victim' : 'neutral');
if (!force && notice.BHasClass(marker))
return;
for (var stale of ['killer', 'victim', 'neutral'])
remC(notice, stale);
addC(notice, marker);
for (var iconId of HiddenIcons) {
var extraIcon = notice.FindChildTraverse(iconId);
if (extraIcon)
sty(extraIcon).visibility = 'collapse';
}
for (var icon of notice.FindChildrenWithClassTraverse('DeathNoticeIcon')) {
sty(icon).verticalAlign = 'top';
if (icon.id === 'Weapon') {
sty(icon).transform = 'translateY(5px)';
sty(icon).uiScale = WeaponIconScale;
} else {
sty(icon).height = ExtraIconHeight;
sty(icon).transform = 'translateY(0px)';
sty(icon).uiScale = '100%';
}
}
for (var label of notice.FindChildrenWithClassTraverse('stratum-bold')) {
sty(label).fontSize = NoticeFontSize;
sty(label).fontWeight = 'bold';
sty(label).letterSpacing = NoticeLetterSpacing;
sty(label).textShadow = NoticeTextShadow;
}
for (var t of notice.FindChildrenWithClassTraverse('DeathNoticeTColor'))
sty(t).color = '#e8c56f';
for (var ct of notice.FindChildrenWithClassTraverse('DeathNoticeCTColor'))
sty(ct).color = '#83a5de';
for (var blurred of notice.FindChildrenWithClassTraverse('DeathNoticeBG'))
sty(blurred).visibility = 'collapse';
for (var vignette of notice.FindChildrenWithClassTraverse('DeathNoticeBGGradient')) {
sty(vignette).visibility = isKiller ? 'collapse' : 'visible';
sty(vignette).opacity = VignetteOpacity;
sty(vignette).height = VignetteHeight;
sty(vignette).verticalAlign = 'center';
}
sty(notice).marginTop = NoticeGap;
for (var border of notice.FindChildrenWithClassTraverse('DeathNoticeBGBorder')) {
sty(border).boxShadow = 'inset #00000000 0px 0px 0px 0px;';
sty(border).backgroundImage = 'none';
sty(border).borderRadius = '5px';
sty(border).border = isKiller ? '1.5px solid #b3070d' : '1.5px solid #00000000';
if (isKiller) {
sty(border).backgroundColor = KillerBar;
} else if (isVictim) {
sty(border).backgroundColor = VictimBar;
} else {
sty(border).backgroundColor = '#00000000';
}
}
};
var StyleDeathNotices = function (force) {
if (!NoticeRoot)
NoticeRoot = find('HudDeathNotice');
if (!NoticeRoot)
return;
for (var notice of NoticeRoot.FindChildrenWithClassTraverse('DeathNotice'))
StyleOneNotice(notice, force);
};
StyleDeathNotices(true);
if (typeof DeathNoticeLoop === 'undefined') {
var DeathNoticeLoop = function () {
try {
StyleDeathNotices(false);
} catch (error) {
NoticeRoot = null;
}
S.Schedule(0.2, DeathNoticeLoop);
};
S.Schedule(0.2, DeathNoticeLoop);
}

})(); } catch (e) { K.err.push("deathnotices: " + e); }
try { (function () {
var DbGeneration = (typeof DbGeneration === 'undefined' ? 0 : DbGeneration) + 1;
var DbOnce = function (panel, marker) {
if (!panel || panel.BHasClass(marker))
return false;
addC(panel, marker);
return true;
};
var DbSet = function (panel, prop, value) {
if (!panel)
return;
try {
sty(panel)[prop] = value;
} catch (error) {
}
};
var DbShadow = '1px 1px 1px 1.0 #000000';
var DbApply = function () {
var root = find('HudDMBonusPanel');
if (!root)
return;
var bg = root.FindChildrenWithClassTraverse('bonuspanel-bg')[0];
if (bg && DbOnce(bg, 'dm-bg')) {
DbSet(bg, 'width', '400px');
DbSet(bg, 'height', '100%');
DbSet(bg, 'backgroundColor', 'gradient( linear, 0% 0%, 100% 0%,'
+ ' from( #000000ED ), color-stop( 0.8, #00000020 ), to( #00000000 ) )');
}
for (var edge of root.FindChildrenWithClassTraverse('bonuspanel-bkg-TOP'))
if (DbOnce(edge, 'dm-edge')) {
DbSet(edge, 'width', '400px');
DbSet(edge, 'height', '2px');
DbSet(edge, 'backgroundColor', 'gradient( linear, 100% 0%, 0% 0%,'
+ ' from( #00000000 ), to( #000000BB ) )');
}
for (var edge2 of root.FindChildrenWithClassTraverse('bonuspanel-bkg-BOT'))
if (DbOnce(edge2, 'dm-edge2')) {
DbSet(edge2, 'width', '400px');
DbSet(edge2, 'height', '2px');
DbSet(edge2, 'verticalAlign', 'bottom');
DbSet(edge2, 'backgroundColor', 'gradient( linear, 100% 0%, 0% 0%,'
+ ' from( #00000000 ), to( #000000BB ) )');
}
for (var title of root.FindChildrenWithClassTraverse('bonuspanel-title-text'))
if (DbOnce(title, 'dm-title')) {
DbSet(title, 'fontFamily', 'Stratum2');
DbSet(title, 'fontSize', '16px');
DbSet(title, 'color', '#dddddd');
DbSet(title, 'textShadow', DbShadow);
}
for (var weapon of root.FindChildrenWithClassTraverse('bonuspanel-title-weapon'))
if (DbOnce(weapon, 'dm-weapon')) {
DbSet(weapon, 'fontFamily', 'Stratum2');
DbSet(weapon, 'fontWeight', 'medium');
DbSet(weapon, 'fontSize', '22px');
DbSet(weapon, 'color', '#ffffff');
DbSet(weapon, 'textShadow', DbShadow);
DbSet(weapon, 'paddingLeft', '4px');
}
for (var points of root.FindChildrenWithClassTraverse('bonuspanel-points'))
if (DbOnce(points, 'dm-points')) {
DbSet(points, 'fontFamily', 'Stratum2');
DbSet(points, 'fontWeight', 'medium');
DbSet(points, 'fontSize', '26px');
DbSet(points, 'color', '#ffffff');
DbSet(points, 'textShadow', DbShadow);
DbSet(points, 'verticalAlign', 'bottom');
DbSet(points, 'textAlign', 'center');
}
for (var timer of root.FindChildrenWithClassTraverse('bonuspanel-timer-text'))
if (DbOnce(timer, 'dm-timer')) {
DbSet(timer, 'fontFamily', 'Stratum2 Bold Monodigit');
DbSet(timer, 'fontWeight', 'bold');
DbSet(timer, 'fontSize', '50px');
DbSet(timer, 'color', '#ffffff');
DbSet(timer, 'horizontalAlign', 'center');
DbSet(timer, 'verticalAlign', 'middle');
}
for (var icon of root.FindChildrenWithClassTraverse('bonuspanel-icon'))
if (DbOnce(icon, 'dm-icon')) {
DbSet(icon, 'height', '64px');
DbSet(icon, 'color', 'white');
DbSet(icon, 'verticalAlign', 'center');
}
for (var killPoints of root.FindChildrenWithClassTraverse('bonuspanel-bonuspoints-points'))
if (DbOnce(killPoints, 'dm-killpoints')) {
DbSet(killPoints, 'fontFamily', 'Stratum2');
DbSet(killPoints, 'fontWeight', 'bold');
DbSet(killPoints, 'fontSize', '32px');
DbSet(killPoints, 'color', '#ffffff');
DbSet(killPoints, 'textShadow', DbShadow);
}
};
var DbTick = function (generation) {
if (generation !== DbGeneration)
return;
try {
DbApply();
} catch (error) {
}
S.Schedule(0.5, function () {
DbTick(generation);
});
};
DbTick(DbGeneration);

})(); } catch (e) { K.err.push("dmbonus: " + e); }
try { (function () {
var fpFailures = {};
var fpSet = function (panel, property, value) {
if (!panel)
return;
try {
sty(panel)[property] = value;
} catch (error) {
if (!fpFailures[property]) {
fpFailures[property] = true;
}
}
};
var fpAdd = function (panel, className) {
if (panel && !panel.BHasClass(className))
addC(panel, className);
};
var fpEach = function (root, className, dress) {
if (!root)
return;
var found = root.FindChildrenWithClassTraverse(className);
for (var at = 0; at < found.length; ++at)
dress(found[at]);
};
var fpBox = {
contentWidth: '510px',
bg: 'gradient( linear, 0% 0%, 100% 0%, from( #00000000 ), to( #000000cc ) )',
fillBg: 'gradient( linear, 0% 0%, 100% 0%, from( #000000cc ), color-stop( 0.70, #000000cc ),'
+ ' to( #00000000 ) )',
avatarMount: '86px',
avatar: '80px',
barWidth: '80px',
barBorder: '1px solid #c2c5ba80',
nameColor: '#cccccc',
nameSize: '30px',
nameHeight: '40px',
descColor: '#c93121',
descSize: '20px',
damageBg: 'gradient( linear, 0% 0%, 100% 0%, from( #00000088 ), color-stop( 0.60, #00000088 ),'
+ ' to( #00000000 ) )',
damageSize: '20px',
itemBorder: '5px solid #000000',
itemBg: '#000000cc',
navColor: '#cccccc',
navSize: '20px',
navShadow: '2px 2px 0px #000000',
ssContentWidth: '650px',
ssBg: 'gradient( linear, 0% 0%, 100% 0%, from( #00000000 ), color-stop( 0.30, #000000cc ),'
+ ' to( #000000cc ) )',
ssAvatarMount: '46px',
ssAvatar: '40px',
ssNameColor: '#ffffff',
ssNameSize: '40px',
ssDescColor: '#c93121',
ssDescSize: '25px',
ssItemWidth: '120px',
};
var fpDress = function () {
var fpMain = find('DeathPanel');
if (fpMain) {
if (fpMain.BHasClass('DeathPanel__BG-Blur'))
remC(fpMain, 'DeathPanel__BG-Blur');
fpEach(fpMain, 'death-panel-bg', function (panel) {
fpSet(panel, 'backgroundImage', 'none');
fpSet(panel, 'backgroundImgOpacity', '0');
});
fpEach(fpMain, 'DeathPanel__Content', function (panel) {
fpSet(panel, 'width', fpBox.contentWidth);
});
fpEach(fpMain, 'DeathPanel__BG', function (panel) {
fpSet(panel, 'backgroundColor', fpBox.bg);
});
var fpAvatar = fpMain.FindChildTraverse('Avatar');
var fpAvatarRow = fpAvatar && fpAvatar.GetParent() ? fpAvatar.GetParent().GetParent()
: null;
if (fpAvatarRow)
fpSet(fpAvatarRow, 'backgroundColor', fpBox.fillBg);
fpEach(fpMain, 'DeathPanel_AvatarBG', function (panel) {
fpSet(panel, 'width', fpBox.avatarMount);
fpSet(panel, 'height', fpBox.avatarMount);
fpSet(panel, 'backgroundColor', 'gradient( linear, 0% 0%, 0% 100%, from( #7e7e7e ),'
+ ' to( #2a2a2a ) )');
});
fpEach(fpMain, 'DeathPanel__Avatar', function (panel) {
fpSet(panel, 'width', fpBox.avatar);
fpSet(panel, 'height', fpBox.avatar);
});
fpEach(fpMain, 'DeathPanel__AvatarHealthBar', function (panel) {
fpSet(panel, 'width', fpBox.barWidth);
fpSet(panel, 'height', '5px');
fpSet(panel, 'border', fpBox.barBorder);
fpSet(panel, 'margin', '3px');
});
fpEach(fpMain, 'DeathPanel__Name', function (panel) {
fpSet(panel, 'color', fpBox.nameColor);
fpSet(panel, 'fontSize', fpBox.nameSize);
fpSet(panel, 'height', fpBox.nameHeight);
fpSet(panel, 'letterSpacing', '0px');
fpAdd(panel, 'additive');
});
fpEach(fpMain, 'DeathPanel__Desc', function (panel) {
fpSet(panel, 'color', fpBox.descColor);
fpSet(panel, 'fontSize', fpBox.descSize);
fpSet(panel, 'paddingLeft', '20px');
fpAdd(panel, 'additive');
});
fpEach(fpMain, 'DeathPanel__Damage', function (panel) {
fpSet(panel, 'backgroundColor', fpBox.damageBg);
fpSet(panel, 'borderTop', '0px solid #00000000');
var kids = panel.Children();
for (var kid = 0; kid < kids.length; ++kid)
if (kids[kid].paneltype === 'Label') {
fpSet(kids[kid], 'fontSize', fpBox.damageSize);
fpSet(kids[kid], 'paddingLeft', '10px');
}
});
fpEach(fpMain, 'DeathPanel__ItemContainer', function (panel) {
fpSet(panel, 'width', '150px');
fpSet(panel, 'borderLeft', fpBox.itemBorder);
fpSet(panel, 'backgroundColor', fpBox.itemBg);
});
fpEach(fpMain, 'DeathPanel__Navigation', function (panel) {
fpSet(panel, 'color', fpBox.navColor);
fpSet(panel, 'fontSize', fpBox.navSize);
fpSet(panel, 'fontWeight', 'bold');
fpSet(panel, 'textShadow', fpBox.navShadow);
fpSet(panel, 'paddingLeft', '10px');
});
}
var fpSS = find('DeathPanelSS');
if (fpSS) {
fpEach(fpSS, 'DeathPanelSS__Content', function (panel) {
fpSet(panel, 'width', fpBox.ssContentWidth);
});
fpEach(fpSS, 'DeathPanelSS__BG', function (panel) {
fpSet(panel, 'backgroundColor', fpBox.ssBg);
});
fpEach(fpSS, 'DeathPanelSS__Logo', function (panel) {
fpSet(panel, 'width', '650px');
fpSet(panel, 'padding', '10px');
fpSet(panel, 'marginLeft', '30px');
fpSet(panel, 'marginBottom', '30px');
fpSet(panel, 'backgroundColor', 'gradient( linear, 0% 0%, 100% 0%, from( #00000000 ),'
+ ' color-stop( 0.30, #00000080 ), to( #00000080 ) )');
});
fpEach(fpSS, 'DeathPanelSS__LogoImage', function (panel) {
fpSet(panel, 'washColor', '#cccccc');
});
fpEach(fpSS, 'DeathPanel_AvatarBG', function (panel) {
fpSet(panel, 'width', fpBox.ssAvatarMount);
fpSet(panel, 'height', fpBox.ssAvatarMount);
});
fpEach(fpSS, 'DeathPanel__Avatar', function (panel) {
fpSet(panel, 'width', fpBox.ssAvatar);
fpSet(panel, 'height', fpBox.ssAvatar);
});
fpEach(fpSS, 'DeathPanel__AvatarHealthBar', function (panel) {
fpSet(panel, 'width', fpBox.ssAvatar);
});
fpEach(fpSS, 'DeathPanelSS__Name', function (panel) {
fpSet(panel, 'color', fpBox.ssNameColor);
fpSet(panel, 'fontSize', fpBox.ssNameSize);
fpSet(panel, 'fontWeight', 'bold');
fpSet(panel, 'marginRight', '10px');
});
fpEach(fpSS, 'DeathPanelSS__Desc', function (panel) {
fpSet(panel, 'color', fpBox.ssDescColor);
fpSet(panel, 'fontSize', fpBox.ssDescSize);
fpSet(panel, 'fontWeight', 'bold');
});
fpEach(fpSS, 'DeathPanel__ItemContainer', function (panel) {
fpSet(panel, 'width', fpBox.ssItemWidth);
});
}
var fpCancel = find('DeathCancel');
if (fpCancel) {
fpSet(fpCancel, 'color', fpBox.navColor);
fpSet(fpCancel, 'fontSize', fpBox.navSize);
fpSet(fpCancel, 'fontWeight', 'bold');
fpSet(fpCancel, 'textShadow', fpBox.navShadow);
}
};
var fpGeneration = (typeof fpGeneration === 'undefined' ? 0 : fpGeneration) + 1;
var fpWasHidden = true;
var fpTick = function (generation) {
if (generation !== fpGeneration)
return;
try {
var root = find('HudDeathPanel');
var hidden = true;
try {
hidden = root ? !(root.visible === true) : true;
} catch (visibleError) {
hidden = root ? root.BHasClass('DeathPanelRoot--Hidden') : true;
}
if (fpWasHidden && !hidden) {
fpDress();
}
fpWasHidden = hidden;
} catch (error) {
}
S.Schedule(0.1, function () {
fpTick(generation);
});
};
S.Schedule(0.1, (function (generation) {
return function () {
fpTick(generation);
};
})(fpGeneration));

})(); } catch (e) { K.err.push("freezepanel: " + e); }
try { (function () {
K.g.dictObjectiveImage = {
0: 'file://{images}/icons/ui/bomb_c4.svg',
1: 'file://{images}/icons/ui/bomb.svg',
2: 'file://{images}/icons/equipment/defuser.svg',
3: 'file://{images}/icons/ui/time_exp.svg',
};

})(); } catch (e) { K.err.push("gamerules_constants: " + e); }
return K.err.length ? K.err.join(" / ") : 1;
//#
var K = $.GetContextPanel().mvSf; if (!K || !K.live) return 0;
var S = K.S, contextPanel = K.C, sty = K.sty, addC = K.addC, remC = K.remC, setC = K.setC, move = K.move, before = K.before, find = K.find;
try { (function () {
var HaOwner = find('jsHudHealthArmorAmmoMore');
if (!HaOwner) {
for (var HaAt = find('hud-HA-main'); HaAt; HaAt = HaAt.GetParent()) {
if (HaAt.GetParent() === contextPanel) {
HaOwner = HaAt;
break;
}
}
}
K.g.HaBox = {
edgeGap: 0,
bottomGap: 0,
height: 55,
hpWidth: 200,
hpBgSize: '100% 100%',
armorWidth: 265,
iconFrameWidth: 30,
iconSize: 20,
hpIconX: 12,
hpIconY: 3,
armorIconX: 10,
armorIconY: 2,
iconOpacity: '0.85',
textFrameWidth: 70,
textFrameHeight: 51,
hpTextX: 36,
armorTextX: 38,
textY: 3,
armorBarX: 109,
fontSize: 42,
textMarginLeft: 5,
color: '#ffffff',
textShadow: '0px 0px 3px 0.0 #000000DD',
criticalShadow: '0px 0px 9px 2.5 #DD0000',
criticalAt: 25,
criticalPlateOpacity: '0.92',
criticalFill: '#ff0000',
barWidth: 82,
barHeight: 9,
barX: 109,
barY: 29,
barTrack: '#03030399',
barBorder: '1px solid #dddddd22',
barOpacity: '0.70',
barThreeDigitX: 109,
healthDigitShift: 5,
armorDigitShift: 19,
armorMax: 100,
};
var HaFailures = {};
var HaSet = function (panel, property, value) {
if (!panel)
return;
try {
sty(panel)[property] = value;
} catch (error) {
if (!HaFailures[property]) {
HaFailures[property] = true;
}
}
};
var HaHideNative = function () {
var owner = find('jsHudHealthArmorAmmoMore');
if (!owner)
return null;
HaSet(owner, 'opacity', '0.0');
var nativeMain = owner.FindChildTraverse('SfMasterMain')
|| find('SfMasterMain');
if (nativeMain) {
HaSet(nativeMain, 'opacity', '0.0');
HaSet(nativeMain, 'visibility', 'collapse');
return nativeMain;
}
var nativeRoot = owner.FindChildrenWithClassTraverse('sfm-main')[0]
|| contextPanel.FindChildrenWithClassTraverse('sfm-main')[0];
if (nativeRoot) {
HaSet(nativeRoot, 'opacity', '0.0');
HaSet(nativeRoot, 'visibility', 'collapse');
return nativeRoot;
}
for (var nativeId of ['SfMasterHealthBackground', 'SfMasterArmorBackground']) {
var nativePlate = owner.FindChildTraverse(nativeId)
|| find(nativeId);
if (nativePlate) {
HaSet(nativePlate, 'opacity', '0.0');
HaSet(nativePlate, 'visibility', 'collapse');
}
}
return owner;
};
var HaTint = function () {
try {
return (typeof K.g.HudTextColor !== 'undefined' && K.g.HudTextColor) ? K.g.HudTextColor : K.g.HaBox.color;
} catch (error) {
return K.g.HaBox.color;
}
};
var HaPlateOpacity = function () {
try {
return (typeof K.g.PlateAlphaValue !== 'undefined' && K.g.PlateAlphaValue !== null)
? String(K.g.PlateAlphaValue) : '1.0';
} catch (error) {
return '1.0';
}
};
var HaDigitCount = function (value) {
value = Math.max(0, Math.floor(Math.abs(value)));
if (value >= 100)
return 3;
if (value >= 10)
return 2;
return 1;
};
var HaPositionBar = function (bar, value, digitShift, threeDigitX) {
if (!bar)
return;
var missing = 3 - HaDigitCount(value);
bar._haX = (threeDigitX || K.g.HaBox.barThreeDigitX) - missing * digitShift;
HaSet(bar, 'x', bar._haX + 'px');
};
var HaOldRoot = find('HA');
if (HaOldRoot)
HaOldRoot.DeleteAsync(0);
if (HaOwner) {
var HaRoot = S.CreatePanel('Panel', contextPanel, 'HA');
HaRoot.hittest = false;
HaSet(HaRoot, 'width', '100%');
HaSet(HaRoot, 'height', '100%');
HaSet(HaRoot, 'zIndex', '20');
HaSet(HaRoot, 'visibility', 'collapse');
HaHideNative();
for (var HaGone of ['hud-HA-bar', 'hud-HA-center', 'hud-HA__stroke']) {
var HaFound = HaOwner.FindChildrenWithClassTraverse(HaGone);
for (var HaOne = 0; HaOne < HaFound.length; ++HaOne) {
HaSet(HaFound[HaOne], 'visibility', 'collapse');
}
}
var HaMain = HaOwner.FindChildTraverse('hud-HA-main');
if (HaMain)
HaSet(HaMain, 'opacity', '0.0');
var HaRow = S.CreatePanel('Panel', HaRoot, 'HARow');
HaRow.hittest = false;
HaSet(HaRow, 'flowChildren', 'none');
HaSet(HaRow, 'width', (K.g.HaBox.hpWidth + K.g.HaBox.armorWidth) + 'px');
HaSet(HaRow, 'height', K.g.HaBox.height + 'px');
HaSet(HaRow, 'horizontalAlign', 'left');
HaSet(HaRow, 'verticalAlign', 'bottom');
HaSet(HaRow, 'marginLeft', K.g.HaBox.edgeGap + 'px');
HaSet(HaRow, 'marginBottom', K.g.HaBox.bottomGap + 'px');
var HaGroup = function (id, token, width, x, iconX, iconY, textX, digitShift, bgSize, align) {
var group = S.CreatePanel('Panel', HaRow, id);
group.hittest = false;
HaSet(group, 'width', width + 'px');
HaSet(group, 'height', '100%');
HaSet(group, 'x', x + 'px');
HaSet(group, 'y', '0px');
HaSet(group, 'horizontalAlign', 'left');
HaSet(group, 'verticalAlign', 'top');
HaSet(group, 'overflow', 'noclip');
K.PaintArt(group, token, bgSize
? {size: bgSize, opacity: HaPlateOpacity()}
: {size: '100% 100%', opacity: HaPlateOpacity()});
var iconFrame = S.CreatePanel('Panel', group, id + 'Icons');
iconFrame.hittest = false;
HaSet(iconFrame, 'width', K.g.HaBox.iconFrameWidth + 'px');
HaSet(iconFrame, 'height', '100%');
HaSet(iconFrame, 'x', iconX + 'px');
HaSet(iconFrame, 'y', iconY + 'px');
HaSet(iconFrame, 'overflow', 'noclip');
var icon = S.CreatePanel('Panel', iconFrame, id + 'Icon');
icon.hittest = false;
HaSet(icon, 'width', K.g.HaBox.iconSize + 'px');
HaSet(icon, 'height', K.g.HaBox.iconSize + 'px');
HaSet(icon, 'horizontalAlign', 'center');
HaSet(icon, 'verticalAlign', 'center');
HaSet(icon, 'opacity', K.g.HaBox.iconOpacity);
var textFrame = S.CreatePanel('Panel', group, id + 'TextFrame');
textFrame.hittest = false;
HaSet(textFrame, 'width', K.g.HaBox.textFrameWidth + 'px');
HaSet(textFrame, 'height', K.g.HaBox.textFrameHeight + 'px');
HaSet(textFrame, 'x', textX + 'px');
HaSet(textFrame, 'y', K.g.HaBox.textY + 'px');
HaSet(textFrame, 'overflow', 'noclip');
var label = S.CreatePanel('Label', textFrame, id + 'Text');
label.hittest = false;
HaSet(label, 'width', '100%');
HaSet(label, 'fontFamily', 'Stratum2');
HaSet(label, 'fontWeight', 'bold');
HaSet(label, 'fontSize', K.g.HaBox.fontSize + 'px');
HaSet(label, 'color', K.g.HaBox.color);
HaSet(label, 'letterSpacing', '0px');
HaSet(label, 'textShadow', K.g.HaBox.textShadow);
HaSet(label, 'marginLeft', K.g.HaBox.textMarginLeft + 'px');
HaSet(label, 'textAlign', align || 'center');
HaSet(label, 'horizontalAlign', align === 'left' ? 'left' : 'center');
HaSet(label, 'textOverflow', 'shrink');
addC(label, 'hud-colored');
var bar = S.CreatePanel('Panel', group, id + 'Bar');
bar.hittest = false;
var barHome = (id === 'HAArmor') ? K.g.HaBox.armorBarX : K.g.HaBox.barThreeDigitX;
bar._haX = barHome;
HaSet(bar, 'width', K.g.HaBox.barWidth + 'px');
HaSet(bar, 'height', K.g.HaBox.barHeight + 'px');
HaSet(bar, 'x', barHome + 'px');
HaSet(bar, 'y', K.g.HaBox.barY + 'px');
HaSet(bar, 'horizontalAlign', 'left');
HaSet(bar, 'verticalAlign', 'top');
HaSet(bar, 'border', K.g.HaBox.barBorder);
HaSet(bar, 'borderRadius', '0px');
HaSet(bar, 'backgroundColor', K.g.HaBox.barTrack);
HaSet(bar, 'opacity', K.g.HaBox.barOpacity);
HaSet(bar, 'overflow', 'noclip');
var fill = S.CreatePanel('Panel', bar, id + 'Fill');
fill.hittest = false;
HaSet(fill, 'height', '100%');
HaSet(fill, 'width', '100%');
HaSet(fill, 'horizontalAlign', 'left');
HaSet(fill, 'verticalAlign', 'top');
HaSet(fill, 'backgroundColor', HaTint());
return {group: group, icon: icon, label: label, bar: bar, fill: fill,
digitShift: digitShift, token: token, bgSize: bgSize, barHome: barHome};
};
var HaHealth = HaGroup('HAHealth', 'hpplate', K.g.HaBox.hpWidth, 0,
K.g.HaBox.hpIconX, K.g.HaBox.hpIconY, K.g.HaBox.hpTextX, K.g.HaBox.healthDigitShift, K.g.HaBox.hpBgSize, 'center');
var HaArmor = HaGroup('HAArmor', 'armorplate', K.g.HaBox.armorWidth, K.g.HaBox.hpWidth,
K.g.HaBox.armorIconX, K.g.HaBox.armorIconY, K.g.HaBox.armorTextX, K.g.HaBox.armorDigitShift, '100% 100%', 'left');
K.PaintArt(HaHealth.icon, 'hpicon', {size: 'contain'});
K.PaintArt(HaArmor.icon, 'armoricon', {size: 'contain'});
}
var HaGeneration = (typeof HaGeneration === 'undefined' ? 0 : HaGeneration) + 1;
var HaSource = function () {
var owner = find('jsHudHealthArmorAmmoMore');
var main = owner ? owner.FindChildTraverse('hud-HA-main') : null;
if (!main)
main = find('hud-HA-main');
if (!main)
return null;
var healthGroup = main.FindChildrenWithClassTraverse('hud-HA-health')[0];
var armorGroup = main.FindChildrenWithClassTraverse('hud-HA-armor')[0];
return {
health: healthGroup ? healthGroup.FindChildrenWithClassTraverse('hud-HA-health_or_ammo-label')[0] : null,
armor: armorGroup ? armorGroup.FindChildrenWithClassTraverse('hud-HA-armor-label')[0] : null,
};
};
var HaRead = function (label) {
if (!label || !label.IsValid())
return null;
try {
var value = parseInt(label.text, 10);
return isFinite(value) ? value : null;
} catch (error) {
return null;
}
};
var HaShow = function (parts, value, max, critical) {
if (!parts || !parts.label)
return;
var shown = (value === null) ? 0 : value;
if (parts.label.Value !== shown) {
parts.label.Value = shown;
parts.label.text = String(shown);
}
var pct = Math.max(0, Math.min(100, Math.round((shown / max) * 100)));
HaSet(parts.fill, 'width', pct + '%');
HaPositionBar(parts.bar, shown, parts.digitShift, parts.barHome);
if (critical !== undefined) {
var lit = shown <= K.g.HaBox.criticalAt;
parts.label.Critical = lit;
HaSet(parts.label, 'textShadow', lit ? K.g.HaBox.criticalShadow : K.g.HaBox.textShadow);
HaSet(parts.fill, 'backgroundColor', lit ? K.g.HaBox.criticalFill : HaTint());
if (parts.group) {
setC(parts.group, 'ha-critical', lit);
K.PaintArt(parts.group, lit ? 'hpredplate' : parts.token, {
size: parts.bgSize,
opacity: lit ? K.g.HaBox.criticalPlateOpacity : HaPlateOpacity(),
});
}
}
};
var HaTick = function (generation) {
if (generation !== HaGeneration)
return;
try {
var owner = find('jsHudHealthArmorAmmoMore');
var healthLabel = find('HAHealthText');
if (owner && healthLabel) {
HaHideNative();
var root = find('HA');
if (root) {
var active = owner.BHasClass('HUD--HA--active');
if (root.BHasClass('ha-active') !== active) {
setC(root, 'ha-active', active);
HaSet(root, 'visibility', active ? 'visible' : 'collapse');
}
}
var health = {
label: healthLabel,
fill: find('HAHealthFill'),
bar: find('HAHealthBar'),
group: find('HAHealth'),
digitShift: K.g.HaBox.healthDigitShift,
token: 'hpplate',
bgSize: K.g.HaBox.hpBgSize,
barHome: K.g.HaBox.barThreeDigitX,
};
var armor = {
label: find('HAArmorText'),
fill: find('HAArmorFill'),
bar: find('HAArmorBar'),
group: find('HAArmor'),
digitShift: K.g.HaBox.armorDigitShift,
token: 'armorplate',
bgSize: '100% 100%',
barHome: K.g.HaBox.armorBarX,
};
var src = HaSource();
HaShow(health, HaRead(src && src.health), 100, true);
HaShow(armor, HaRead(src && src.armor), K.g.HaBox.armorMax);
var main = find('hud-HA-main');
var icon = find('HAArmorIcon');
if (main && icon) {
var wanted = main.BHasClass('HUD--has-helmet') ? 'helmeticon' : 'armoricon';
if (icon.Src !== wanted) {
icon.Src = wanted;
K.PaintArt(icon, wanted, {size: 'contain'});
}
}
}
} catch (error) {
}
S.Schedule(0.1, function () {
HaTick(generation);
});
};
S.Schedule(0.0, (function (generation) {
return function () {
HaTick(generation);
};
})(HaGeneration));

})(); } catch (e) { K.err.push("healtharmor: " + e); }
try { (function () {
K.g.IconUtil = (function () {
var FallbackPng = function (elIconPanel, basePath) {
var tried = false;
try {
S.RegisterEventHandler('ImageFailedLoad', elIconPanel, function () {
if (tried)
return;
tried = true;
elIconPanel.SetImage(basePath + '.png');
});
} catch (error) {
}
};
return {
FallbackPng: FallbackPng,
};
})();

})(); } catch (e) { K.err.push("icon: " + e); }
try { (function () {
var Jp = {
width: 700,
height: 56,
top: 86,
inset: 2,
logoScale: 0.75,
logoOpacity: '0.95',
logoTop: 2,
logoLeft: 0,
verb: 'Playing on team',
fontSize: 34,
fontWeight: 'black',
textTop: 6,
textOpacity: '0.85',
letterSpacing: 0,
color: '#ffffff',
logoGap: 8,
fade: 0.6,
rise: -35,
hold: 3.0,
permanent: false,
};
var JpSides = {
ct: {
cls: 'HUD--team--ct',
logo: 's2r://panorama/images/icons/ct_logo.vsvg',
side: '#counter-terrorists',
english: 'Counter-Terrorists',
},
t: {
cls: 'HUD--team--terrorist',
logo: 's2r://panorama/images/icons/t_logo.vsvg',
side: '#terrorists',
english: 'Terrorists',
},
};
var JpLocalize = function (token) {
try {
var text = S.Localize(token);
return (text && text.length > 1 && text.charAt(0) !== '#') ? text : null;
} catch (error) {
return null;
}
};
var JpTextCache = (typeof JpTextCache === 'undefined' ? {} : JpTextCache);
var JpText = function (which) {
var key = which + '|' + Jp.verb;
if (JpTextCache[key])
return JpTextCache[key];
var side = JpSides[which];
var whole = (Jp.verb + ' ' + (JpLocalize(side.side) || side.english)).toUpperCase();
JpTextCache[key] = whole;
return whole;
};
var JpTeam = function () {
try {
var team = GameStateAPI.GetPlayerTeamNumber(GameStateAPI.GetLocalPlayerXuid());
if (team === 3)
return 'ct';
if (team === 2)
return 't';
} catch (error) {
}
for (var at = contextPanel; at; at = at.GetParent()) {
if (at.BHasClass(JpSides.ct.cls))
return 'ct';
if (at.BHasClass(JpSides.t.cls))
return 't';
}
for (var cls of [JpSides.ct.cls, JpSides.t.cls]) {
if (contextPanel.FindChildrenWithClassTraverse(cls).length)
return cls === JpSides.ct.cls ? 'ct' : 't';
}
return null;
};
var JpOld = find('Join');
if (JpOld)
JpOld.DeleteAsync(0);
var JpBar = S.CreatePanel('Panel', contextPanel, 'Join');
JpBar.hittest = false;
sty(JpBar).width = Jp.width + 'px';
sty(JpBar).height = Jp.height + 'px';
sty(JpBar).horizontalAlign = 'center';
sty(JpBar).verticalAlign = 'top';
sty(JpBar).marginTop = Jp.top + 'px';
sty(JpBar).zIndex = '21';
sty(JpBar).overflow = 'noclip';
sty(JpBar).opacity = '0.0';
sty(JpBar).transform = 'translateY(' + Jp.rise + 'px)';
sty(JpBar).transitionProperty = 'opacity, transform';
sty(JpBar).transitionDuration = Jp.fade + 's, ' + Jp.fade + 's';
sty(JpBar).transitionTimingFunction = 'linear';
K.PaintArt(JpBar, 'joinplate');
var JpLogoBox = Math.round(Jp.height * Jp.logoScale);
var JpLogo = S.CreatePanel('Image', JpBar, 'JoinLogo');
JpLogo.hittest = false;
JpLogo.SetImage(JpSides.ct.logo);
sty(JpLogo).width = JpLogoBox + 'px';
sty(JpLogo).height = JpLogoBox + 'px';
sty(JpLogo).horizontalAlign = 'left';
sty(JpLogo).verticalAlign = 'top';
sty(JpLogo).marginLeft = (Jp.inset + Jp.logoLeft) + 'px';
sty(JpLogo).marginTop = (Jp.inset + Jp.logoTop) + 'px';
sty(JpLogo).opacity = Jp.logoOpacity;
var JpTextLeft = Jp.inset + JpLogoBox + Jp.logoGap;
var JpTextWidth = Jp.width - JpTextLeft - 12;
var JpTextZone = S.CreatePanel('Panel', JpBar, 'JoinTextZone');
JpTextZone.hittest = false;
sty(JpTextZone).width = JpTextWidth + 'px';
sty(JpTextZone).height = '100%';
sty(JpTextZone).marginLeft = JpTextLeft + 'px';
sty(JpTextZone).overflow = 'noclip';
var JpLabel = S.CreatePanel('Label', JpTextZone, 'JoinText');
JpLabel.hittest = false;
sty(JpLabel).width = 'fit-children';
sty(JpLabel).height = (Jp.fontSize + 4) + 'px';
sty(JpLabel).horizontalAlign = 'center';
sty(JpLabel).verticalAlign = 'top';
sty(JpLabel).marginTop = (Jp.inset + Jp.textTop) + 'px';
sty(JpLabel).textAlign = 'center';
sty(JpLabel).fontFamily = 'Stratum2';
sty(JpLabel).fontWeight = Jp.fontWeight;
sty(JpLabel).fontSize = Jp.fontSize + 'px';
sty(JpLabel).lineHeight = Jp.fontSize + 'px';
sty(JpLabel).letterSpacing = Jp.letterSpacing + 'px';
sty(JpLabel).color = Jp.color;
sty(JpLabel).opacity = Jp.textOpacity;
sty(JpLabel).whiteSpace = 'nowrap';
var JpFitFont = function (label, max) {
if (!label)
return;
var size = Jp.fontSize;
var tries = 0;
var step = function () {
if (!label.IsValid())
return;
var scale = label.actualuiscale_x || 1;
var width = label.actuallayoutwidth / scale;
if (width > 0 && (width <= max || tries >= 6))
return;
if (width > 0)
tries += 1;
size -= 2;
if (size < 18)
return;
sty(label).fontSize = size + 'px';
sty(label).lineHeight = size + 'px';
sty(label).height = (size + 4) + 'px';
S.Schedule(0.05, step);
};
S.Schedule(0.05, step);
};
var JpHide = function (bar) {
if (!bar || !bar.IsValid() || !bar.Shown)
return;
bar.Shown = false;
sty(bar).opacity = '0.0';
sty(bar).transform = 'translateY(' + Jp.rise + 'px)';
};
var JpSerial = (typeof JpSerial === 'undefined' ? 0 : JpSerial);
var JpShow = function (bar, which) {
var side = JpSides[which];
var logo = bar.FindChildTraverse('JoinLogo');
var label = bar.FindChildTraverse('JoinText');
if (!logo || !label)
return;
logo.SetImage(side.logo);
label.text = JpText(which);
label.FitSize = Jp.fontSize;
sty(label).fontSize = Jp.fontSize + 'px';
sty(label).lineHeight = Jp.fontSize + 'px';
sty(label).height = (Jp.fontSize + 4) + 'px';
JpFitFont(label, JpTextWidth - 8);
bar.Shown = true;
sty(bar).opacity = '1.0';
sty(bar).transform = 'translateY(0px)';
JpSerial = JpSerial + 1;
if (Jp.permanent) {
return;
}
var mine = JpSerial;
S.Schedule(Jp.fade + Jp.hold, function () {
try {
if (mine === JpSerial)
JpHide(bar);
} catch (error) {
}
});
};
var JpGates = {
live: 'HUD--HA--active',
intro: 'HUD--team-preview-camera',
};
var JpGamephase = function () {
try {
var data = GameStateAPI.GetTimeDataJSO();
return data ? Number(data.gamephase) : -1;
} catch (error) {
return -1;
}
};
var JpReady = function () {
if (JpGamephase() !== 2 && JpGamephase() !== 3)
return false;
for (var at = contextPanel; at; at = at.GetParent())
if (at.BHasClass(JpGates.intro))
return false;
var owner = find('jsHudHealthArmorAmmoMore');
return !!owner && owner.BHasClass(JpGates.live);
};
var JpWatch = function () {
var bar = find('Join');
if (!bar)
return;
var team = JpTeam();
var ready = JpReady();
if (typeof bar.Seed === 'undefined') {
bar.Seed = team;
bar.Owed = !!team;
return;
}
if (bar.Seed !== team) {
bar.Seed = team;
bar.Owed = !!team;
}
if (!bar.Owed || !team || !ready)
return;
bar.Owed = false;
JpShow(bar, team);
};
var JpGeneration = (typeof JpGeneration === 'undefined' ? 0 : JpGeneration) + 1;
var JpTick = function (generation) {
if (generation !== JpGeneration)
return;
try {
JpWatch();
} catch (error) {
}
S.Schedule(0.25, function () {
JpTick(generation);
});
};
S.Schedule(0.0, (function (generation) {
return function () {
JpTick(generation);
};
})(JpGeneration));

})(); } catch (e) { K.err.push("joinpanel: " + e); }
try { (function () {
var Kc = {
cardWidth: 24,
cardHeight: 24,
cardGap: 1,
slots: 5,
rowX: 6,
rowY: 3,
rowWidth: 126,
rowHeight: 28,
moreWidth: 64,
moreHeight: 24,
moreIcon: 24,
moreTimesX: 28,
moreCountX: 39,
countSize: '20px',
countColor: '#f0eee4',
fxPark: -3000,
popMs: 330,
};
var KcHiddenIds = ['hud-HA__kills', 'hud-HA__kills--fx', 'hud-HA__Specialkills--fx'];
var KcSet = function (panel, property, value) {
if (!panel)
return;
try {
sty(panel)[property] = value;
} catch (error) {
}
};
var KcHideStock = function () {
var cards = null;
for (var at = 0; at < KcHiddenIds.length; ++at) {
var panel = find(KcHiddenIds[at]);
if (!panel)
continue;
KcSet(panel, 'visibility', 'collapse');
if (at === 0)
cards = panel;
}
return cards;
};
var KcParkFx = function () {
for (var at = 1; at < KcHiddenIds.length; ++at) {
var fx = find(KcHiddenIds[at]);
if (fx && !fx.BHasClass('fx-parked')) {
addC(fx, 'fx-parked');
KcSet(fx, 'y', Kc.fxPark + 'px');
}
}
};
var KcListeners = ['HUD--on-kill--listener', 'HUD--health--on-damage--listener',
'HUD--has-armor--on-pickup--listener', 'HUD--on-reload--listener',
'HUD--weapon--on-change--listener', 'HUD--weapon--on-fired--listener'];
var KcNoGlow = function (cards) {
var owner = cards.GetParent();
if (!owner)
return;
for (var at = 0; at < KcListeners.length; ++at) {
var listener = KcListeners[at];
var trigger = listener.substring(0, listener.length - '--listener'.length);
for (var hit of owner.FindChildrenWithClassTraverse(listener))
remC(hit, listener);
for (var lit of owner.FindChildrenWithClassTraverse(trigger))
lit.RemoveClass(trigger);
}
};
var KcHasClassUp = function (panel, name) {
for (var at = panel; at; at = at.GetParent()) {
if (at.BHasClass(name))
return true;
}
return false;
};
var KcCount = function (cards) {
if (KcHasClassUp(cards, 'HUD--NumKills--extra'))
return Kc.slots + 1;
for (var n = Kc.slots; n >= 1; --n)
if (KcHasClassUp(cards, 'HUD--NumKills--' + n))
return n;
return 0;
};
var KcHeadshot = function (cards, index) {
return KcHasClassUp(cards, 'HUD--Kill' + index + '--headshot');
};
var KcOldRow = find('Kills');
if (KcOldRow)
KcOldRow.DeleteAsync(0);
var KcParent = function () {
return find('Ammo') || contextPanel;
};
var KcRow = null;
var KcLastCount = -1;
var KcBuild = function (parent) {
var row = S.CreatePanel('Panel', parent, 'Kills');
row.hittest = false;
sty(row).width = Kc.rowWidth + 'px';
sty(row).height = Kc.rowHeight + 'px';
sty(row).x = Kc.rowX + 'px';
sty(row).y = Kc.rowY + 'px';
sty(row).horizontalAlign = 'left';
sty(row).verticalAlign = 'top';
sty(row).flowChildren = 'right';
sty(row).overflow = 'noclip';
sty(row).zIndex = '5';
sty(row).visibility = 'collapse';
var more = S.CreatePanel('Panel', row, 'KillMore');
more.hittest = false;
sty(more).width = Kc.moreWidth + 'px';
sty(more).height = Kc.moreHeight + 'px';
sty(more).visibility = 'collapse';
K.PaintArt(more, 'killicon', {size: Kc.cardWidth + 'px ' + Kc.cardHeight + 'px'});
var moreIcon = S.CreatePanel('Panel', more, 'KillMoreIcon');
moreIcon.hittest = false;
sty(moreIcon).width = Kc.moreIcon + 'px';
sty(moreIcon).height = Kc.moreIcon + 'px';
sty(moreIcon).x = '0px';
sty(moreIcon).y = '0px';
K.PaintArt(moreIcon, 'killoutline', {size: Kc.moreIcon + 'px ' + Kc.moreIcon + 'px'});
var moreTimes = S.CreatePanel('Label', more, 'KillMoreTimes');
moreTimes.hittest = false;
sty(moreTimes).x = Kc.moreTimesX + 'px';
sty(moreTimes).y = '0px';
sty(moreTimes).verticalAlign = 'center';
sty(moreTimes).fontFamily = 'Stratum2';
sty(moreTimes).fontSize = Kc.countSize;
sty(moreTimes).fontWeight = 'bold';
sty(moreTimes).color = Kc.countColor;
sty(moreTimes).textShadow = '1px 1px 0px #000000';
moreTimes.text = 'x';
var moreCount = S.CreatePanel('Label', more, 'KillMoreCount');
moreCount.hittest = false;
sty(moreCount).x = Kc.moreCountX + 'px';
sty(moreCount).y = '0px';
sty(moreCount).verticalAlign = 'center';
sty(moreCount).fontFamily = 'Stratum2';
sty(moreCount).fontSize = Kc.countSize;
sty(moreCount).fontWeight = 'bold';
sty(moreCount).color = Kc.countColor;
sty(moreCount).textShadow = '1px 1px 0px #000000';
for (var at = 0; at < Kc.slots; ++at) {
var card = S.CreatePanel('Panel', row, 'Kill' + (at + 1));
card.hittest = false;
sty(card).width = Kc.cardWidth + 'px';
sty(card).height = Kc.cardHeight + 'px';
sty(card).marginRight = Kc.cardGap + 'px';
sty(card).overflow = 'noclip';
sty(card).visibility = 'collapse';
card._kcHeadshot = false;
K.PaintArt(card, 'killicon', {size: '100% 100%'});
}
return row;
};
var KcSetCardArt = function (card, headshot) {
if (card._kcHeadshot === headshot)
return;
card._kcHeadshot = headshot;
if (headshot) {
K.PaintArt(card, 'killiconhs', {size: '22px 22px', position: 'center center'});
} else {
K.PaintArt(card, 'killicon', {size: '100% 100%', position: 'center center'});
}
};
var KcPop = function (card) {
sty(card).transitionProperty = 'pre-transform-scale2d, opacity';
sty(card).transitionDuration = '0.12s';
sty(card).transitionTimingFunction = 'ease-out';
sty(card).transitionDelay = '0s';
sty(card).preTransformScale2d = '0.4';
sty(card).opacity = '0.0';
S.Schedule(0.0, function () {
sty(card).preTransformScale2d = '1.25';
sty(card).opacity = '1.0';
});
S.Schedule(0.12, function () {
sty(card).preTransformScale2d = '1.0';
});
};
var KcApply = function () {
var cards = KcHideStock();
if (!cards)
return false;
KcNoGlow(cards);
var parent = KcParent();
if (KcRow && KcRow.IsValid() && KcRow.GetParent() !== parent)
move(KcRow, parent);
if (!KcRow || !KcRow.IsValid())
return false;
var kills = KcCount(cards);
var extra = KcHasClassUp(cards, 'HUD--NumKills--extra');
var shown = extra ? 0 : Math.min(kills, Kc.slots);
if (KcRow.BHasClass('kc-active') !== (kills > 0)) {
setC(KcRow, 'kc-active', kills > 0);
sty(KcRow).visibility = kills > 0 ? 'visible' : 'collapse';
}
for (var at = 1; at <= Kc.slots; ++at) {
var card = KcRow.FindChildTraverse('Kill' + at);
if (!card)
continue;
var visible = at <= shown;
var wasVisible = card.BHasClass('kc-visible');
setC(card, 'kc-visible', visible);
sty(card).visibility = visible ? 'visible' : 'collapse';
if (visible)
KcSetCardArt(card, KcHeadshot(cards, at));
if (visible && !wasVisible && kills > KcLastCount)
KcPop(card);
}
var more = KcRow.FindChildTraverse('KillMore');
if (more) {
sty(more).visibility = extra ? 'visible' : 'collapse';
if (extra) {
var countLabel = KcRow.FindChildTraverse('KillMoreCount');
if (countLabel) {
var total = cards.FindChildTraverse('hud-HA-kill-count');
var n = total ? parseInt(total.text, 10) : 0;
countLabel.text = String(isFinite(n) && n > 0 ? n : kills);
}
}
}
KcLastCount = kills;
return true;
};
KcParkFx();
var KcGeneration = (typeof KcGeneration === 'undefined' ? 0 : KcGeneration) + 1;
var KcTick = function (generation) {
if (generation !== KcGeneration)
return;
try {
var parent = KcParent();
if ((!KcRow || !KcRow.IsValid()) && parent)
KcRow = KcBuild(parent);
KcApply();
} catch (error) {
}
S.Schedule(0.1, function () {
KcTick(generation);
});
};
S.Schedule(0.0, (function (generation) {
return function () {
KcTick(generation);
};
})(KcGeneration));

})(); } catch (e) { K.err.push("killcount: " + e); }
return K.err.length ? K.err.join(" / ") : 1;
//#
var K = $.GetContextPanel().mvSf; if (!K || !K.live) return 0;
var S = K.S, contextPanel = K.C, sty = K.sty, addC = K.addC, remC = K.remC, setC = K.setC, move = K.move, before = K.before, find = K.find;
try { (function () {
var Msg = {
width: 440,
height: 107,
nudge: 130,
raise: 173,
fade: '0.2s',
park: -3000,
bg: 'gradient( linear, 0% 0%, 100% 0%, from( #000000BB ), color-stop( 0.7, #000000BB ), to( #00000000 ) )',
bgStart: 'gradient( linear, 0% 0%, 100% 0%, from( #000000BB ), color-stop( 0.2, #00000000 ), to( #00000000 ) )',
icon: 108,
iconLeft: -54,
iconEdge: -2,
textLeft: 7,
alertColor: '#ff5454',
alertSize: 24,
textSize: 22,
textLine: 23,
textMax: 340,
textOpacity: '0.9',
textTop: 9,
textBottom: 8,
chatBottom: 54,
chatBg: '#00000099',
};
var MsgOnce = function (panel, marker, write) {
if (!panel || panel.BHasClass(marker))
return false;
addC(panel, marker);
write(panel);
return true;
};
var MsgAlive = function (panel) {
try {
return !!(panel && panel.IsValid());
} catch (error) {
return false;
}
};
var MsgAlertText = function () {
var text = S.Localize('#UI_Alert');
return (!text || text.charAt(0) === '#') ? 'ALERT' : text;
};
var MsgSources = [];
for (var MsgFound of contextPanel.FindChildrenWithClassTraverse('hud-hint')) {
MsgSources.push({
root: MsgFound,
label: MsgFound.FindChildTraverse('JsHintLabel'),
high: MsgFound.BHasClass('high-priority'),
});
MsgOnce(MsgFound, 'msg-parked', function (panel) {
sty(panel).y = Msg.park + 'px';
});
}
MsgSources.sort(function (a, b) {
return (b.high ? 1 : 0) - (a.high ? 1 : 0);
});
var MsgOldBar = find('Hint');
if (MsgOldBar)
MsgOldBar.DeleteAsync(0);
var MsgBar = S.CreatePanel('Panel', contextPanel, 'Hint');
MsgBar.hittest = false;
sty(MsgBar).width = Msg.width + 'px';
sty(MsgBar).height = Msg.height + 'px';
sty(MsgBar).flowChildren = 'right';
sty(MsgBar).horizontalAlign = 'center';
sty(MsgBar).verticalAlign = 'bottom';
sty(MsgBar).marginBottom = Msg.raise + 'px';
sty(MsgBar).marginLeft = Msg.nudge + 'px';
sty(MsgBar).backgroundColor = Msg.bgStart;
sty(MsgBar).overflow = 'noclip';
sty(MsgBar).opacity = '0.0';
sty(MsgBar).transitionProperty = 'background-color';
sty(MsgBar).transitionDuration = Msg.fade;
sty(MsgBar).transitionTimingFunction = 'ease-in-out';
var MsgIcon = S.CreatePanel('Panel', MsgBar, 'HintIcon');
MsgIcon.hittest = false;
sty(MsgIcon).width = Msg.icon + 'px';
sty(MsgIcon).height = Msg.icon + 'px';
sty(MsgIcon).marginLeft = Msg.iconLeft + 'px';
sty(MsgIcon).marginTop = Msg.iconEdge + 'px';
sty(MsgIcon).marginBottom = Msg.iconEdge + 'px';
sty(MsgIcon).verticalAlign = 'center';
K.PaintArt(MsgIcon, 'alerticon', {size: 'contain'});
var MsgColumn = S.CreatePanel('Panel', MsgBar, 'HintText');
MsgColumn.hittest = false;
sty(MsgColumn).flowChildren = 'down';
sty(MsgColumn).verticalAlign = 'top';
sty(MsgColumn).horizontalAlign = 'left';
sty(MsgColumn).height = 'fit-children';
sty(MsgColumn).marginLeft = Msg.textLeft + 'px';
sty(MsgColumn).paddingTop = Msg.textTop + 'px';
sty(MsgColumn).paddingBottom = Msg.textBottom + 'px';
var MsgAlert = S.CreatePanel('Label', MsgColumn, 'HintAlert');
MsgAlert.hittest = false;
MsgAlert.text = MsgAlertText();
sty(MsgAlert).color = Msg.alertColor;
sty(MsgAlert).fontFamily = 'Stratum2';
sty(MsgAlert).fontWeight = 'medium';
sty(MsgAlert).fontSize = Msg.alertSize + 'px';
sty(MsgAlert).letterSpacing = '0px';
sty(MsgAlert).paddingBottom = '1px';
sty(MsgAlert).horizontalAlign = 'left';
sty(MsgAlert).textAlign = 'left';
var MsgLabel = S.CreatePanel('Label', MsgColumn, 'HintLabel');
MsgLabel.hittest = false;
sty(MsgLabel).color = '#ffffff';
sty(MsgLabel).opacity = Msg.textOpacity;
sty(MsgLabel).fontFamily = 'Stratum2';
sty(MsgLabel).fontWeight = 'medium';
sty(MsgLabel).fontSize = Msg.textSize + 'px';
sty(MsgLabel).lineHeight = Msg.textLine + 'px';
sty(MsgLabel).maxWidth = Msg.textMax + 'px';
sty(MsgLabel).letterSpacing = '0px';
sty(MsgLabel).horizontalAlign = 'left';
sty(MsgLabel).textAlign = 'left';
var MsgPlain = function (text) {
return text.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, '');
};
var MsgWatch = function () {
for (var at = MsgSources.length - 1; at >= 0; --at) {
var parked = MsgSources[at];
if (!MsgAlive(parked.root)) {
MsgSources.splice(at, 1);
continue;
}
try {
MsgOnce(parked.root, 'msg-parked', function (panel) {
sty(panel).y = Msg.park + 'px';
});
} catch (error) {
}
}
if (!MsgSources.length) {
for (var fresh of contextPanel.FindChildrenWithClassTraverse('hud-hint')) {
var freshLabel = null;
var freshHigh = false;
try {
freshLabel = fresh.FindChildTraverse('JsHintLabel');
freshHigh = fresh.BHasClass('high-priority');
} catch (error) {
continue;
}
try {
sty(fresh).y = Msg.park + 'px';
addC(fresh, 'msg-parked');
} catch (error) {
}
MsgSources.push({root: fresh, label: freshLabel, high: freshHigh});
}
MsgSources.sort(function (a, b) {
return (b.high ? 1 : 0) - (a.high ? 1 : 0);
});
}
var live = null;
var text = '';
for (var src of MsgSources) {
if (!MsgAlive(src.root))
continue;
var visible = false;
try {
visible = src.root.BHasClass('hud-hint--visible');
} catch (error) {
continue;
}
if (!visible)
continue;
var found = '';
try {
found = (src.label && src.label.text) || '';
} catch (error) {
found = '';
}
if (!found)
continue;
live = src;
text = MsgPlain(found);
break;
}
var shown = live ? 1 : 0;
if (MsgBar.Shown !== shown) {
MsgBar.Shown = shown;
sty(MsgBar).opacity = shown ? '1.0' : '0.0';
sty(MsgBar).backgroundColor = shown ? Msg.bg : Msg.bgStart;
}
if (!live)
return;
if (MsgLabel.Text !== text) {
MsgLabel.Text = text;
MsgLabel.text = text;
}
};
var MsgRadioDress = function () {
var root = find('HudRadio');
if (!root)
return;
MsgOnce(root.FindChildTraverse('RadioPanelBG'), 'msg-radio-bg', function (panel) {
sty(panel).width = '100%';
sty(panel).height = '100%';
sty(panel).backgroundColor = '#000000';
sty(panel).opacity = '0.45';
});
MsgOnce(root.FindChildTraverse('RadioPanel'), 'msg-radio-box', function (panel) {
sty(panel).fontFamily = 'Stratum2';
sty(panel).fontWeight = 'normal';
sty(panel).backgroundColor = '#000000b3';
sty(panel).paddingBottom = '12px';
sty(panel).margin = '8px';
});
for (var opts of root.FindChildrenWithClassTraverse('RadioTextOptions'))
MsgOnce(opts, 'msg-radio-opt', function (panel) {
sty(panel).fontSize = '18px';
sty(panel).color = '#CCCCCC';
sty(panel).margin = '0px 0px 0px 12px';
});
};
var MsgRadioHeads = function () {
var root = find('HudRadio');
if (!root)
return;
for (var head of root.FindChildrenWithClassTraverse('RadioTextHeading'))
MsgOnce(head, 'msg-radio-head', function (panel) {
sty(panel).fontWeight = 'bold';
sty(panel).fontSize = '24px';
sty(panel).color = '#999999';
sty(panel).textTransform = 'uppercase';
sty(panel).letterSpacing = '0.5px';
sty(panel).textShadow = '1px 1px 1px 1.0 #000000';
});
};
var MsgGeneration = (typeof MsgGeneration === 'undefined' ? 0 : MsgGeneration) + 1;
var MsgTick = function (generation) {
if (generation !== MsgGeneration)
return;
try {
MsgWatch();
} catch (error) {
}
try {
MsgRadioHeads();
} catch (error) {
}
try {
MsgRadioDress();
} catch (error) {
}
S.Schedule(0.1, function () {
MsgTick(generation);
});
};
S.Schedule(0.1, (function (generation) {
return function () {
MsgTick(generation);
};
})(MsgGeneration));

})(); } catch (e) { K.err.push("messages: " + e); }
try { (function () {
var OldRoot = find('MoneyRoot');
if (OldRoot)
OldRoot.DeleteAsync(0);
var Root = S.CreatePanel('Panel', contextPanel, 'MoneyRoot');
sty(Root).width = '100%';
sty(Root).height = '100%';
sty(Root).zIndex = '20';
Root.hittest = false;
var MoneyBase = {
left: 0,
top: 385,
width: 250,
height: 39,
fontSize: 31,
rowLeft: 9,
iconSize: 28,
iconGap: 26,
};
var PlateAlpha = 'f6';
var PlateGradient = 'gradient( linear, 100% 0%, 0% 0%, from( #00000000 ), color-stop( 0.25, #000000' + PlateAlpha + ' ), to( #000000' + PlateAlpha + ' ) )';
var MoneyPlate = S.CreatePanel('Panel', Root, 'Money');
sty(MoneyPlate).horizontalAlign = 'left';
sty(MoneyPlate).verticalAlign = 'top';
sty(MoneyPlate).marginLeft = MoneyBase.left + 'px';
sty(MoneyPlate).marginTop = MoneyBase.top + 'px';
sty(MoneyPlate).width = MoneyBase.width + 'px';
sty(MoneyPlate).height = MoneyBase.height + 'px';
sty(MoneyPlate).backgroundColor = PlateGradient;
sty(MoneyPlate).visibility = 'collapse';
K.g.MoneyApplyAlpha = function (alpha) {
if (typeof alpha !== 'number' || !isFinite(alpha) || !MoneyPlate)
return false;
alpha = Math.max(0, Math.min(1, alpha));
var scaled = Math.round(parseInt(PlateAlpha, 16) * alpha);
var hex = ('0' + scaled.toString(16)).slice(-2);
var gradient = 'gradient( linear, 100% 0%, 0% 0%, from( #00000000 ), color-stop( 0.25, #000000'
+ hex + ' ), to( #000000' + hex + ' ) )';
if (MoneyPlate.Gradient === gradient)
return true;
MoneyPlate.Gradient = gradient;
sty(MoneyPlate).backgroundColor = gradient;
return true;
};
var MoneyRow = S.CreatePanel('Panel', MoneyPlate, 'MoneyRow');
sty(MoneyRow).flowChildren = 'right';
sty(MoneyRow).width = 'fit-children';
sty(MoneyRow).height = '100%';
sty(MoneyRow).horizontalAlign = 'left';
sty(MoneyRow).marginLeft = MoneyBase.rowLeft + 'px';
var MoneyBuyIcon = S.CreatePanel('Image', MoneyRow, 'MoneyBuyIcon');
MoneyBuyIcon.SetImage('s2r://panorama/images/icons/ui/buyzone.vsvg');
addC(MoneyBuyIcon, 'additive');
sty(MoneyBuyIcon).width = MoneyBase.iconSize + 'px';
sty(MoneyBuyIcon).height = MoneyBase.iconSize + 'px';
sty(MoneyBuyIcon).marginRight = MoneyBase.iconGap + 'px';
sty(MoneyBuyIcon).verticalAlign = 'center';
sty(MoneyBuyIcon).washColor = '#7CC213';
sty(MoneyBuyIcon).opacity = '0.0';
var MoneyText = S.CreatePanel('Label', MoneyRow, 'MoneyText');
sty(MoneyText).verticalAlign = 'center';
sty(MoneyText).fontFamily = 'Stratum2 Bold Monodigit';
sty(MoneyText).fontSize = MoneyBase.fontSize + 'px';
sty(MoneyText).color = K.g.HudTextColor || '#ffffff';
sty(MoneyText).textShadow = '2px 1px 2px 1.0 #000000cc';
var Cs2Money = find('HudMoney');
if (!Cs2Money) {
} else {
var ReadMoney = function () {
try {
return S.Localize('#buymenu_money', Cs2Money);
} catch (error) {
return null;
}
};
var ShowMoney = function (amount) {
if (typeof amount === 'number') {
MoneyText.text = '$' + amount;
return;
}
var formatted = ReadMoney();
if (formatted && formatted.length > 1)
MoneyText.text = formatted;
};
ShowMoney(null);
if (typeof MoneyHandler !== 'undefined' && MoneyHandler !== null)
S.UnregisterEventHandler('UpdateHudMoney', Cs2Money, MoneyHandler);
var MoneyHandler = S.RegisterEventHandler('UpdateHudMoney', Cs2Money, function (amount) {
ShowMoney(amount);
});
for (var drawn of Cs2Money.FindChildrenWithClassTraverse('money-text'))
sty(drawn).visibility = 'collapse';
}
var HideBuyMenuMoney = function () {
for (var id of ['BuyMenuMoney', 'buymenu-info-money']) {
var panel = find(id);
if (!panel || panel.BHasClass('money-hidden'))
continue;
var parts = panel.FindChildrenWithClassTraverse('money-text');
if (!parts.length)
continue;
for (var at = 0; at < parts.length; ++at)
sty(parts[at]).visibility = 'collapse';
addC(panel, 'money-hidden');
}
};
var MoneyDrawn = function () {
var panel = find('HudMoney');
if (!panel)
return false;
for (var at = panel; at && at !== contextPanel; at = at.GetParent()) {
if (!at.visible || at.BIsTransparent())
return false;
}
return true;
};
var MarkState = function (panel, marker, on) {
if (panel.BHasClass(marker) === on)
return false;
if (on)
addC(panel, marker);
else
remC(panel, marker);
return true;
};
var HudTick = function () {
try {
HideBuyMenuMoney();
var plate = find('Money');
var icon = find('MoneyBuyIcon');
var owner = find('HudMoney');
if (plate && icon && owner) {
var drawn = MoneyDrawn();
if (MarkState(plate, 'money-drawn', drawn)) {
sty(plate).visibility = drawn ? 'visible' : 'collapse';
}
var inBuyZone = owner.BHasClass('money__in-buy-zone');
if (MarkState(icon, 'buy-shown', inBuyZone)) {
sty(icon).opacity = inBuyZone ? '0.8' : '0.0';
}
}
} catch (error) {
}
S.Schedule(0.25, function () {
HudTick();
});
};
if (typeof HudStarted === 'undefined') {
var HudStarted = true;
S.Schedule(0.25, function () {
HudTick();
});
}

})(); } catch (e) { K.err.push("money: " + e); }
try { (function () {
var Pb = {
width: 475,
marginLeft: 130,
marginTop: 32,
anchorHeight: '50%',
bg: 'gradient( linear, 0% 0%, 100% 0%, from( #000000BB ),' + ' color-stop( 0.7, #000000BB ), to( #00000000 ) )',
iconSize: 114,
iconMargin: -56,
rowMarginLeft: 8,
rowMarginTop: 11,
titleFont: 24,
titleColor: '#FFFFFF',
timeFont: 24,
timeColor: '#ff6060',
textWidth: 360,
trackWidth: 230,
trackHeight: 13,
trackMarginLeft: 0,
trackBg: 'gradient( linear, 0% 0%, 100% 0%, from( #26262676 ),' + ' color-stop( 0.5, #26262676 ), to( #00000000 ) )',
fillHeight: 9,
fillColor: '#ff2222FF',
infoFont: 22,
infoColor: '#ffffff',
infoOpacity: '0.9',
infoMarginLeft: 0,
infoMarginTop: 3,
fade: 0.2,
park: -3000,
titleFallback: 'Defuse Time:',
};
var PbFailures = {};
var PbSet = function (panel, property, value) {
if (!panel)
return;
try {
sty(panel)[property] = value;
} catch (error) {
if (!PbFailures[property]) {
PbFailures[property] = true;
}
}
};
var PbLocalize = function (token) {
var text = S.Localize(token);
return (text && text.length > 1 && text.charAt(0) !== '#') ? text : null;
};
var PbTitleCache = (typeof PbTitleCache === 'undefined' ? null : PbTitleCache);
var PbTitleText = function () {
if (!PbTitleCache)
PbTitleCache = PbLocalize('#SFUIHUD_InfoPanel_DefuseTitle') || Pb.titleFallback;
return PbTitleCache;
};
var PbSeconds = function (text) {
var raw = String(text === undefined || text === null ? '' : text).trim();
if (!raw)
return null;
var parts = raw.split(':');
var total = 0;
for (var at = 0; at < parts.length; ++at) {
var piece = parseFloat(parts[at]);
if (!isFinite(piece) || piece < 0)
return null;
total = total * 60 + piece;
}
return total;
};
var PbFraction = function (remaining, total) {
if (!(total > 0) || remaining === null || remaining === undefined)
return null;
var fraction = remaining / total;
return fraction < 0 ? 0 : (fraction > 1 ? 1 : fraction);
};
var PbAdvance = function (shown, fraction) {
if (fraction === null)
return null;
return (shown === undefined || fraction <= shown) ? fraction : null;
};
var PbPark = function (owner) {
if (!owner || owner.BHasClass('progress-parked'))
return;
addC(owner, 'progress-parked');
PbSet(owner, 'y', Pb.park + 'px');
};
var PbOld = find('ProgressAnchor');
if (PbOld)
PbOld.DeleteAsync(0);
var PbAnchor = S.CreatePanel('Panel', contextPanel, 'ProgressAnchor');
PbAnchor.hittest = false;
PbAnchor.hittestchildren = false;
PbSet(PbAnchor, 'width', '100%');
PbSet(PbAnchor, 'height', Pb.anchorHeight);
PbSet(PbAnchor, 'horizontalAlign', 'center');
PbSet(PbAnchor, 'verticalAlign', 'bottom');
PbSet(PbAnchor, 'overflow', 'noclip');
PbSet(PbAnchor, 'zIndex', '20');
var PbBar = S.CreatePanel('Panel', PbAnchor, 'Progress');
PbBar.hittest = false;
var PbIconInset = -Pb.iconMargin;
PbSet(PbBar, 'width', (Pb.width + PbIconInset) + 'px');
PbSet(PbBar, 'height', Pb.iconSize + 'px');
PbSet(PbBar, 'horizontalAlign', 'center');
PbSet(PbBar, 'verticalAlign', 'top');
PbSet(PbBar, 'marginTop', Pb.marginTop + 'px');
PbSet(PbBar, 'marginLeft', (Pb.marginLeft - PbIconInset) + 'px');
PbSet(PbBar, 'flowChildren', 'none');
PbSet(PbBar, 'overflow', 'noclip');
PbSet(PbBar, 'opacity', '0.0');
PbSet(PbBar, 'transitionProperty', 'opacity');
PbSet(PbBar, 'transitionDuration', Pb.fade + 's');
PbSet(PbBar, 'transitionDelay', '0s');
PbSet(PbBar, 'transitionTimingFunction', 'linear');
var PbBackground = S.CreatePanel('Panel', PbBar, 'ProgressBackground');
PbBackground.hittest = false;
PbSet(PbBackground, 'x', PbIconInset + 'px');
PbSet(PbBackground, 'width', Pb.width + 'px');
PbSet(PbBackground, 'height', '100%');
PbSet(PbBackground, 'backgroundColor', Pb.bg);
var PbIcon = S.CreatePanel('Panel', PbBar, 'ProgressIcon');
PbIcon.hittest = false;
PbSet(PbIcon, 'width', Pb.iconSize + 'px');
PbSet(PbIcon, 'height', Pb.iconSize + 'px');
PbSet(PbIcon, 'x', '0px');
PbSet(PbIcon, 'verticalAlign', 'center');
PbSet(PbIcon, 'zIndex', '1');
for (var PbToken of ['defuseicon', 'alerticon']) {
var PbLayer = S.CreatePanel('Panel', PbIcon, 'ProgressIcon_' + PbToken);
PbLayer.hittest = false;
PbSet(PbLayer, 'width', '100%');
PbSet(PbLayer, 'height', '100%');
K.PaintArt(PbLayer, PbToken, {size: 'contain'});
}
var PbWarmOld = find('ProgressWarm');
if (PbWarmOld)
PbWarmOld.DeleteAsync(0);
var PbCol = S.CreatePanel('Panel', PbBar, 'ProgressCol');
PbCol.hittest = false;
PbSet(PbCol, 'flowChildren', 'down');
PbSet(PbCol, 'width', Pb.textWidth + 'px');
PbSet(PbCol, 'height', 'fit-children');
PbSet(PbCol, 'x', (Pb.iconSize + Pb.rowMarginLeft) + 'px');
PbSet(PbCol, 'marginTop', Pb.rowMarginTop + 'px');
var PbRow = S.CreatePanel('Panel', PbCol, 'ProgressRow');
PbRow.hittest = false;
PbSet(PbRow, 'width', '100%');
PbSet(PbRow, 'height', Pb.titleFont + 'px');
var PbTitle = S.CreatePanel('Label', PbRow, 'ProgressTitle');
PbTitle.hittest = false;
PbSet(PbTitle, 'horizontalAlign', 'left');
PbSet(PbTitle, 'verticalAlign', 'center');
PbSet(PbTitle, 'fontFamily', 'Stratum2');
PbSet(PbTitle, 'fontWeight', 'bold');
PbSet(PbTitle, 'fontSize', Pb.titleFont + 'px');
PbSet(PbTitle, 'lineHeight', Pb.titleFont + 'px');
PbSet(PbTitle, 'letterSpacing', '0px');
PbSet(PbTitle, 'color', Pb.titleColor);
PbTitle.text = PbTitleText();
var PbTime = S.CreatePanel('Label', PbRow, 'ProgressTime');
PbTime.hittest = false;
PbSet(PbTime, 'horizontalAlign', 'right');
PbSet(PbTime, 'verticalAlign', 'center');
PbSet(PbTime, 'textAlign', 'right');
PbSet(PbTime, 'fontFamily', 'Stratum2');
PbSet(PbTime, 'fontWeight', 'bold');
PbSet(PbTime, 'fontSize', Pb.timeFont + 'px');
PbSet(PbTime, 'lineHeight', Pb.timeFont + 'px');
PbSet(PbTime, 'color', Pb.timeColor);
var PbTrack = S.CreatePanel('Panel', PbCol, 'ProgressTrack');
PbTrack.hittest = false;
PbSet(PbTrack, 'width', Pb.trackWidth + 'px');
PbSet(PbTrack, 'height', Pb.trackHeight + 'px');
PbSet(PbTrack, 'marginLeft', Pb.trackMarginLeft + 'px');
PbSet(PbTrack, 'horizontalAlign', 'left');
PbSet(PbTrack, 'backgroundColor', Pb.trackBg);
var PbFill = S.CreatePanel('Panel', PbTrack, 'ProgressFill');
PbFill.hittest = false;
PbSet(PbFill, 'width', '100%');
PbSet(PbFill, 'height', Pb.fillHeight + 'px');
PbSet(PbFill, 'horizontalAlign', 'left');
PbSet(PbFill, 'verticalAlign', 'center');
PbSet(PbFill, 'backgroundColor', Pb.fillColor);
var PbInfo = S.CreatePanel('Label', PbCol, 'ProgressInfo');
PbInfo.hittest = false;
PbSet(PbInfo, 'width', '100%');
PbSet(PbInfo, 'horizontalAlign', 'left');
PbSet(PbInfo, 'textAlign', 'left');
PbSet(PbInfo, 'marginLeft', Pb.infoMarginLeft + 'px');
PbSet(PbInfo, 'marginTop', Pb.infoMarginTop + 'px');
PbSet(PbInfo, 'fontFamily', 'Stratum2');
PbSet(PbInfo, 'fontWeight', 'medium');
PbSet(PbInfo, 'fontSize', Pb.infoFont + 'px');
PbSet(PbInfo, 'lineHeight', '24px');
PbSet(PbInfo, 'letterSpacing', '0px');
PbSet(PbInfo, 'color', Pb.infoColor);
PbSet(PbInfo, 'opacity', Pb.infoOpacity);
PbSet(PbInfo, 'textOverflow', 'shrink');
var PbCountdown = function (owner) {
var found = owner.FindChildrenWithClassTraverse('hud-progress-bar-info-countdown-text');
return (found && found.length) ? found[0] : null;
};
var PbRead = function (panel) {
if (!panel)
return '';
try {
return String(panel.text === undefined || panel.text === null ? '' : panel.text);
} catch (error) {
return '';
}
};
var PbWrite = function (panel, text) {
if (!panel || panel.Text === text)
return;
panel.Text = text;
panel.text = text;
};
var PbWatch = function () {
var owner = find('HudProgressBar');
var bar = find('Progress');
if (!owner || !bar)
return;
PbPark(owner);
var icon = bar.FindChildTraverse('ProgressIcon');
var time = bar.FindChildTraverse('ProgressTime');
var fill = bar.FindChildTraverse('ProgressFill');
var info = bar.FindChildTraverse('ProgressInfo');
if (!icon || !time || !fill || !info)
return;
var up = owner.BHasClass('hud-progress-bar--visible');
var defusing = owner.BHasClass('hud-progress-bar__defuse')
|| owner.BHasClass('hud-progress-bar__defuse-nokit');
PbSet(icon.FindChildTraverse('ProgressIcon_defuseicon'), 'visibility', defusing ? 'visible' : 'collapse');
PbSet(icon.FindChildTraverse('ProgressIcon_alerticon'), 'visibility', defusing ? 'collapse' : 'visible');
if (up) {
var raw = PbRead(PbCountdown(owner));
var remaining = PbSeconds(raw);
if (remaining !== null && remaining > 0 && !(bar.Total > 0))
bar.Total = remaining;
if (owner.BHasClass('hud-progress-bar--switched')) {
if (!bar.Switched) {
bar.Switched = true;
if (remaining !== null && remaining > 0)
bar.Total = remaining;
bar.Shown = undefined;
}
} else {
bar.Switched = false;
}
var fraction = PbAdvance(bar.Shown, PbFraction(remaining, bar.Total));
if (fraction !== null) {
bar.Shown = fraction;
PbSet(fill, 'width', (fraction * 100) + '%');
}
PbWrite(time, raw);
PbWrite(info, PbRead(owner.FindChildTraverse('ActionLabel')));
}
var state = up ? 'up' : 'down';
if (bar.State === state)
return;
var was = bar.State;
bar.State = state;
if (state === 'up') {
PbSet(bar, 'opacity', '1.0');
} else if (was === 'up') {
PbSet(bar, 'opacity', '0.0');
bar.Total = null;
bar.Shown = undefined;
bar.Switched = false;
PbSet(fill, 'width', '100%');
} else {
return;
}
};
var PbGeneration = (typeof PbGeneration === 'undefined' ? 0 : PbGeneration) + 1;
var PbTick = function (generation) {
if (generation !== PbGeneration)
return;
try {
PbWatch();
} catch (error) {
}
S.Schedule(0.1, function () {
PbTick(generation);
});
};
S.Schedule(0.0, (function (generation) {
return function () {
PbTick(generation);
};
})(PbGeneration));

})(); } catch (e) { K.err.push("progressbar: " + e); }
try { (function () {
var RadBox = {
inner: '#000000',
square: '280px',
squareInner: '270px',
round: '260px',
roundInner: '250px',
vignette: '274px',
vignettePaint: 'gradient( radial, 50% 50%, 0px 0px, 125px 125px, from( #00000000 ),'
+ ' to( #00000044 ) )',
onMap: '10px',
offMap: '16px',
death: '17px',
};
var RadFailures = {};
var RadSet = function (panel, property, value) {
if (!panel)
return;
try {
sty(panel)[property] = value;
} catch (error) {
if (!RadFailures[property]) {
RadFailures[property] = true;
}
}
};
var RadDressFrame = function (radar) {
addC(radar, 'radar-dressed');
var square = radar.FindChildTraverse('Radar__Square');
if (square) {
RadSet(square, 'width', RadBox.square);
RadSet(square, 'height', RadBox.square);
RadSet(square, 'backgroundColor', RadBox.inner);
var inner = square.FindChildTraverse('Radar__Square--Inner');
if (inner) {
RadSet(inner, 'width', RadBox.squareInner);
RadSet(inner, 'height', RadBox.squareInner);
RadSet(inner, 'backgroundColor', RadBox.inner);
RadSet(inner, 'worldBlur', 'none');
}
var map = square.FindChildTraverse('Radar__Square--InnerTransform');
if (map && map.BHasClass('additive'))
remC(map, 'additive');
var border = square.FindChildTraverse('Radar__Square--Border');
if (border) {
RadSet(border, 'width', RadBox.square);
RadSet(border, 'height', RadBox.square);
if (!square.FindChildTraverse('RadarVignette')) {
var vignette = S.CreatePanel('Panel', square, 'RadarVignette');
RadSet(vignette, 'width', RadBox.vignette);
RadSet(vignette, 'height', RadBox.vignette);
RadSet(vignette, 'horizontalAlign', 'center');
RadSet(vignette, 'verticalAlign', 'center');
RadSet(vignette, 'backgroundColor', RadBox.vignettePaint);
before(square, vignette, border);
}
}
}
var round = radar.FindChildTraverse('Radar__Round');
if (round) {
RadSet(round, 'width', RadBox.round);
RadSet(round, 'height', RadBox.round);
var roundInner = round.FindChildTraverse('Radar__Round--Inner');
if (roundInner) {
RadSet(roundInner, 'width', RadBox.roundInner);
RadSet(roundInner, 'height', RadBox.roundInner);
RadSet(roundInner, 'backgroundColor', RadBox.inner);
RadSet(roundInner, 'worldBlur', 'none');
}
var roundMap = round.FindChildTraverse('Radar__Round--InnerTransform');
if (roundMap && roundMap.BHasClass('additive'))
remC(roundMap, 'additive');
var roundBorder = round.FindChildTraverse('Radar__Round--Border');
if (roundBorder) {
RadSet(roundBorder, 'width', RadBox.round);
RadSet(roundBorder, 'height', RadBox.round);
}
}
};
var RadDressIcons = function (icons) {
addC(icons, 'radar-dressed');
var each = function (id, dress) {
var found = icons.FindChildTraverse(id);
if (found)
dress(found);
};
each('CTOnMap', function (panel) {
RadSet(panel, 'width', RadBox.onMap);
RadSet(panel, 'height', RadBox.onMap);
});
each('TOnMap', function (panel) {
RadSet(panel, 'width', RadBox.onMap);
RadSet(panel, 'height', RadBox.onMap);
});
each('CTOffMap', function (panel) {
RadSet(panel, 'width', RadBox.offMap);
RadSet(panel, 'height', RadBox.offMap);
});
each('TOffMap', function (panel) {
RadSet(panel, 'width', RadBox.offMap);
RadSet(panel, 'height', RadBox.offMap);
});
each('EnemyOffMap', function (panel) {
RadSet(panel, 'width', RadBox.offMap);
RadSet(panel, 'height', RadBox.offMap);
});
each('EnemyOnMap', function (panel) {
RadSet(panel, 'imgShadow', 'none');
});
each('CTDeath', function (panel) {
RadSet(panel, 'width', RadBox.death);
RadSet(panel, 'height', RadBox.death);
});
each('TDeath', function (panel) {
RadSet(panel, 'width', RadBox.death);
RadSet(panel, 'height', RadBox.death);
});
each('EnemyDeath', function (panel) {
RadSet(panel, 'width', RadBox.death);
RadSet(panel, 'height', RadBox.death);
});
};
var RadGeneration = (typeof RadGeneration === 'undefined' ? 0 : RadGeneration) + 1;
var RadTick = function (generation) {
if (generation !== RadGeneration)
return;
try {
var radar = find('Radar');
if (radar && !radar.BHasClass('radar-dressed'))
RadDressFrame(radar);
if (radar) {
var rows = radar.FindChildrenWithClassTraverse('PlayerIcons');
for (var at = 0; at < rows.length; ++at)
if (!rows[at].BHasClass('radar-dressed'))
RadDressIcons(rows[at]);
}
} catch (error) {
}
S.Schedule(0.5, function () {
RadTick(generation);
});
};
S.Schedule(0.5, (function (generation) {
return function () {
RadTick(generation);
};
})(RadGeneration));

})(); } catch (e) { K.err.push("radar: " + e); }
try { (function () {
var ReticleGeneration = (typeof ReticleGeneration === 'undefined' ? 0 : ReticleGeneration) + 1;
var ReticleDress = function (content) {
if (!content.BHasClass('additive'))
addC(content, 'additive');
var names = content.FindChildrenWithClassTraverse('playerid__name');
for (var at = 0; at < names.length; ++at) {
try {
sty(names[at]).fontSize = '26px';
sty(names[at]).padding = '0px 2px 0px 2px';
sty(names[at]).letterSpacing = '0px';
} catch (error) {
return;
}
}
};
var ReticleTick = function (generation) {
if (generation !== ReticleGeneration)
return;
try {
var host = find('VisiblePlayerIDs');
if (host) {
var cards = host.FindChildrenWithClassTraverse('playerid__content');
for (var at = 0; at < cards.length; ++at) {
if (!cards[at].BHasClass('dressed')) {
addC(cards[at], 'dressed');
ReticleDress(cards[at]);
}
}
}
} catch (error) {
}
S.Schedule(0.25, function () {
ReticleTick(generation);
});
};
S.Schedule(0.25, (function (generation) {
return function () {
ReticleTick(generation);
};
})(ReticleGeneration));

})(); } catch (e) { K.err.push("reticle: " + e); }
return K.err.length ? K.err.join(" / ") : 1;
//#
var K = $.GetContextPanel().mvSf; if (!K || !K.live) return 0;
var S = K.S, contextPanel = K.C, sty = K.sty, addC = K.addC, remC = K.remC, setC = K.setC, move = K.move, before = K.before, find = K.find;
try { (function () {
var RisCfg = {
width: 750,
canvasW: 750,
canvasH: 75,
marginX: 50,
rowY: 292,
reveal: 5,
line: 4,
bg: '#333333d0',
stripBg: 'rgba(40,40,40,0.9)',
graphBg: 'rgba(40,40,40,0.8)',
guide: '1px solid rgba(200,200,200,0.1)',
ct: '#B5D4EE',
t: '#EAD18A',
dot: 32,
fade: 0.2,
};
var RisState = {
root: null, plot: null, beams: null, segs: null, damage: null,
plaque: null, plaqueText: null, plaqueLogo: null, headLogo: null, guides: null,
living: null, map: {},
xRange: 1, slice: 1, prev: 50, perspective: 2, localTeam: 0, local: '',
winner: '', gen: 0, listening: false,
};
var RisValues = function (data) {
if (!data)
return [];
if (data.length === Number(data.length))
return data;
var out = [];
for (var key in data)
if (data.hasOwnProperty(key))
out.push(data[key]);
return out;
};
var RisLoc = function (token, fallback) {
var text = null;
try {
text = S.Localize(token, RisState.root || contextPanel);
} catch (error) {
text = null;
}
return (text && text.length > 1 && text.charAt(0) !== '#') ? text : fallback;
};
var RisSfx = function (name) {
try {
if (typeof UiToolkitAPI !== 'undefined' && UiToolkitAPI.PlaySoundEvent)
UiToolkitAPI.PlaySoundEvent(name);
} catch (error) {
}
};
var RisSetting = function (name) {
try {
return GameInterfaceAPI.GetSettingString(name);
} catch (error) {
return '';
}
};
var RisTeamClan = function (isCT) {
try {
return GameStateAPI.GetTeamClanName(isCT ? 'CT' : 'TERRORIST') || (isCT ? 'CT' : 'T');
} catch (error) {
return isCT ? 'CT' : 'T';
}
};
var RisXuid = function () {
try {
var team = GameStateAPI.GetAssociatedTeamNumber(RisState.local);
if (GameStateAPI.IsDemoOrHltv() || (team !== 2 && team !== 3))
return GameStateAPI.GetHudPlayerXuid();
return GameStateAPI.GetLocalPlayerXuid();
} catch (error) {
try {
return GameStateAPI.GetLocalPlayerXuid();
} catch (inner) {
return RisState.local;
}
}
};
var RisTeamOf = function (xuid) {
try {
var team = GameStateAPI.GetAssociatedTeamNumber(xuid);
if (team === 2 || team === 3)
return team;
} catch (error) {
}
return 2;
};
var RisPalette = ['199,187,139', '168,122,224', '116,172,87', '103,167,244', '234,124,68'];
var RisVictimColor = function (index) {
try {
if (typeof K.g.TeamColor !== 'undefined' && K.g.TeamColor.GetTeamColorCss)
return K.g.TeamColor.GetTeamColorCss(index);
} catch (error) {
}
return 'rgb(' + (RisPalette[Number(index) % 5] || '160,160,160') + ')';
};
var RisOdds = function (terroristOdds) {
return RisState.perspective === 2 ? terroristOdds : 100 - terroristOdds;
};
var RisPlot = function (point) {
return [
RisCfg.canvasW / RisState.xRange * point[0],
RisCfg.canvasH - (RisCfg.canvasH / 100 * point[1]),
];
};
var RisPanel = function (parent, id) {
var panel = S.CreatePanel('Panel', parent, id);
panel.hittest = false;
return panel;
};
var RisDress = function (panel, prop, value) {
try {
sty(panel)[prop] = value;
} catch (error) {
}
};
var RisBuild = function () {
var host = find('HudWinPanel') || contextPanel;
var root = RisPanel(host, 'RisRoot');
RisDress(root, 'width', RisCfg.width + 'px');
RisDress(root, 'y', RisCfg.rowY + 'px');
RisDress(root, 'horizontalAlign', 'center');
RisDress(root, 'flowChildren', 'down');
RisDress(root, 'visibility', 'collapse');
RisState.root = root;
var plaque = RisPanel(root, 'RisWinnerPlaque');
RisDress(plaque, 'width', RisCfg.width + 'px');
RisDress(plaque, 'height', '40px');
RisDress(plaque, 'opacity', '0.0');
RisDress(plaque, 'transitionProperty', 'opacity');
RisDress(plaque, 'transitionDuration', RisCfg.fade + 's');
RisDress(plaque, 'backgroundColor', 'gradient( linear, 0% 0%, 100% 0%,'
+ ' from( #00000000 ), color-stop( 0.2, #333333f0 ),'
+ ' color-stop( 0.8, #333333f0 ), to( #00000000 ) )');
var plaqueLogo = RisPanel(plaque, 'RisWinnerLogo');
RisDress(plaqueLogo, 'width', '100px');
RisDress(plaqueLogo, 'height', '100px');
RisDress(plaqueLogo, 'horizontalAlign', 'center');
RisDress(plaqueLogo, 'y', '14px');
RisDress(plaqueLogo, 'opacity', '0.1');
var plaqueText = S.CreatePanel('Label', plaque, 'RisWinnerText');
plaqueText.hittest = false;
RisDress(plaqueText, 'width', '100%');
RisDress(plaqueText, 'height', '40px');
RisDress(plaqueText, 'horizontalAlign', 'center');
RisDress(plaqueText, 'verticalAlign', 'center');
RisDress(plaqueText, 'textAlign', 'center');
RisDress(plaqueText, 'fontFamily', 'Stratum2');
RisDress(plaqueText, 'fontWeight', 'bold');
RisDress(plaqueText, 'fontSize', '22px');
RisDress(plaqueText, 'letterSpacing', '1px');
RisDress(plaqueText, 'textTransform', 'uppercase');
RisDress(plaqueText, 'color', '#ffffff');
RisState.plaque = plaque;
RisState.plaqueText = plaqueText;
RisState.plaqueLogo = plaqueLogo;
var main = RisPanel(root, 'RisMain');
RisDress(main, 'width', RisCfg.width + 'px');
RisDress(main, 'marginTop', '5px');
RisDress(main, 'backgroundColor', RisCfg.bg);
var head = RisPanel(main, 'RisHeader');
RisDress(head, 'width', '100%');
RisDress(head, 'height', '40px');
RisDress(head, 'backgroundColor', RisCfg.stripBg);
RisDress(head, 'flowChildren', 'right');
RisDress(head, 'paddingLeft', '8px');
var headLogo = RisPanel(head, 'RisHeadLogo');
RisDress(headLogo, 'width', '20px');
RisDress(headLogo, 'height', '20px');
RisDress(headLogo, 'verticalAlign', 'center');
RisState.headLogo = headLogo;
var headTitle = S.CreatePanel('Label', head, 'RisHeadTitle');
headTitle.hittest = false;
RisDress(headTitle, 'height', '40px');
RisDress(headTitle, 'verticalAlign', 'center');
RisDress(headTitle, 'marginLeft', '5px');
RisDress(headTitle, 'fontFamily', 'Stratum2');
RisDress(headTitle, 'fontSize', '16px');
RisDress(headTitle, 'letterSpacing', '1px');
RisDress(headTitle, 'color', '#ffffff');
RisState.headTitle = headTitle;
var center = RisPanel(main, 'RisCenter');
RisDress(center, 'width', '100%');
RisDress(center, 'height', RisCfg.canvasH + 'px');
RisDress(center, 'zIndex', '1');
var guidesBg = RisPanel(center, 'RisGraphBg');
RisDress(guidesBg, 'width', '100%');
RisDress(guidesBg, 'height', '100%');
RisDress(guidesBg, 'backgroundColor', RisCfg.graphBg);
var margin = RisPanel(guidesBg, 'RisMargin');
RisDress(margin, 'width', RisCfg.marginX + 'px');
RisDress(margin, 'height', '100%');
RisDress(margin, 'backgroundColor', 'gradient( linear, 100% 0%, 0% 0%,'
+ ' from( #00000030 ), color-stop( 0.2, #00000000 ), to( #00000000 ) )');
var guides = RisPanel(guidesBg, 'RisGuides');
RisDress(guides, 'x', RisCfg.marginX + 'px');
RisDress(guides, 'width', '700px');
RisDress(guides, 'height', '100%');
RisDress(guides, 'flowChildren', 'down');
for (var half = 0; half < 2; ++half) {
var interval = RisPanel(guides, 'RisInterval' + half);
RisDress(interval, 'width', '100%');
RisDress(interval, 'height', '50%');
RisDress(interval, 'borderTop', RisCfg.guide);
RisDress(interval, 'borderBottom', RisCfg.guide);
}
var living = RisPanel(guidesBg, 'RisLivingBg');
RisDress(living, 'height', '100%');
RisDress(living, 'horizontalAlign', 'right');
RisDress(living, 'backgroundColor', 'gradient( linear, 0% 0%, 100% 0%,'
+ ' from( #00000030 ), color-stop( 0.05, #00000000 ), to( #00000000 ) )');
RisState.guides = guides;
RisState.living = living;
var graph = RisPanel(center, 'RisGraph');
RisDress(graph, 'x', RisCfg.marginX + 'px');
RisDress(graph, 'width', RisCfg.canvasW + 'px');
RisDress(graph, 'height', RisCfg.canvasH + 'px');
RisDress(graph, 'overflow', 'noclip');
var beams = RisPanel(graph, 'RisBeams');
RisDress(beams, 'width', RisCfg.canvasW + 'px');
RisDress(beams, 'height', '100%');
RisDress(beams, 'zIndex', '-1');
var segs = RisPanel(graph, 'RisSegments');
RisDress(segs, 'width', RisCfg.canvasW + 'px');
RisDress(segs, 'height', '100%');
var plot = RisPanel(graph, 'RisPlot');
RisDress(plot, 'width', RisCfg.canvasW + 'px');
RisDress(plot, 'height', '100%');
RisState.beams = beams;
RisState.segs = segs;
RisState.plot = plot;
var bottom = RisPanel(main, 'RisBottom');
RisDress(bottom, 'width', '100%');
RisDress(bottom, 'height', '67px');
RisDress(bottom, 'backgroundColor', RisCfg.stripBg);
var damage = RisPanel(bottom, 'RisDamageRow');
RisDress(damage, 'width', RisCfg.canvasW + 'px');
RisDress(damage, 'height', '35px');
RisDress(damage, 'horizontalAlign', 'center');
RisDress(damage, 'verticalAlign', 'bottom');
RisDress(damage, 'transform', 'translateX( ' + RisCfg.marginX + 'px )');
RisDress(damage, 'overflow', 'noclip');
RisState.damage = damage;
};
var RisWipe = function (panel) {
if (!panel)
return;
try {
panel.RemoveAndDeleteChildren();
} catch (error) {
}
};
var RisBeam = function (key, teamNumber, plotPoint) {
var color = teamNumber === 3 ? RisCfg.ct : RisCfg.t;
var beam = RisPanel(RisState.beams, 'RisBeam-' + key);
RisDress(beam, 'width', '28px');
RisDress(beam, 'x', (plotPoint[0] - 14) + 'px');
RisDress(beam, 'y', plotPoint[1] + 'px');
RisDress(beam, 'height', (RisCfg.canvasH - plotPoint[1] + 69) + 'px');
RisDress(beam, 'backgroundColor', 'gradient( linear, 0% 100%, 0% 0%,'
+ ' from( ' + color + '00 ), color-stop( 0.6, ' + color + '10 ),'
+ ' to( ' + color + '40 ) )');
};
var RisSegment = function (from, to, color) {
var dx = to[0] - from[0];
var dy = to[1] - from[1];
var len = Math.sqrt(dx * dx + dy * dy);
if (len < 0.5)
return;
var deg = Math.atan2(dy, dx) * 180 / Math.PI;
var seg = RisPanel(RisState.segs, 'RisSeg' + RisState.segs.GetChildCount());
RisDress(seg, 'x', from[0] + 'px');
RisDress(seg, 'y', (from[1] - RisCfg.line / 2) + 'px');
RisDress(seg, 'width', len + 'px');
RisDress(seg, 'height', RisCfg.line + 'px');
RisDress(seg, 'transformOrigin', '0% 50%');
RisDress(seg, 'transform', 'rotateZ( ' + deg + 'deg )');
RisDress(seg, 'backgroundColor', color);
RisDress(seg, 'visibility', 'collapse');
RisDress(seg, 'opacity', '0.0');
seg.RisReveal = function () {
RisDress(seg, 'visibility', 'visible');
RisDress(seg, 'opacity', '1.0');
};
};
var RisRevealBox = function (panel) {
RisDress(panel, 'transitionProperty', 'opacity');
RisDress(panel, 'transitionDuration', RisCfg.fade + 's');
RisDress(panel, 'transitionTimingFunction', 'ease-out');
RisDress(panel, 'opacity', '0.0');
panel.RisReveal = function () {
RisDress(panel, 'opacity', '1.0');
};
};
var RisDotLabel = function (outer, text, color) {
var label = S.CreatePanel('Label', outer, 'RisChance');
label.hittest = false;
RisDress(label, 'width', '100%');
RisDress(label, 'y', '6px');
RisDress(label, 'horizontalAlign', 'center');
RisDress(label, 'textAlign', 'center');
RisDress(label, 'fontFamily', 'Stratum2 bold');
RisDress(label, 'fontSize', '12px');
RisDress(label, 'textTransform', 'uppercase');
RisDress(label, 'textShadow', '1px 1px black');
label.text = text;
RisDress(label, 'color', color || '#8a8a8a');
return label;
};
var RisChanceColor = function (delta) {
var frac = Math.min(1, Math.max(0, (delta + 20) / 40));
return 'rgb(' + Math.round((1 - frac) * 255) + ',' + Math.round(frac * 255) + ',0)';
};
var RisObjectiveSrc = function (type) {
var at = Number(type);
return [K.g.dictObjectiveImage[at] || K.g.dictObjectiveImage[3], at >= 2];
};
var RisDot = function (event, plotPoint, chance) {
var victim = event.victim_data;
var objective = event.objective_data;
var outer = RisPanel(RisState.plot,
'RisEvent-' + (victim ? 'x' + victim.xuid : 'obj' + objective.type));
RisDress(outer, 'width', '50px');
RisDress(outer, 'height', '100px');
RisDress(outer, 'x', (plotPoint[0] - 25) + 'px');
RisDress(outer, 'y', (plotPoint[1] - 50) + 'px');
RisDress(outer, 'overflow', 'noclip');
var box = RisPanel(outer, 'RisBox');
RisDress(box, 'width', RisCfg.dot + 'px');
RisDress(box, 'height', RisCfg.dot + 'px');
RisDress(box, 'horizontalAlign', 'center');
RisDress(box, 'verticalAlign', 'center');
RisDress(box, 'border', '1px solid black');
RisDress(box, 'borderRadius', '5px');
RisDress(box, 'backgroundColor', '#777777');
RisRevealBox(box);
var reveals = [box];
var bCT = false;
if (victim) {
bCT = victim.team_number === 3;
if (!victim.is_bot) {
var avatar = S.CreatePanel('CSGOAvatarImage', box, 'RisAvatar');
avatar.hittest = false;
RisDress(avatar, 'width', RisCfg.dot + 'px');
RisDress(avatar, 'height', RisCfg.dot + 'px');
RisDress(avatar, 'borderRadius', '3px');
RisDress(avatar, 'overflow', 'noclip');
RisDress(avatar, 'horizontalAlign', 'center');
RisDress(avatar, 'verticalAlign', 'center');
try {
avatar.PopulateFromPlayerSlot(GameStateAPI.GetPlayerSlot(String(victim.xuid)));
} catch (error) {
}
var strip = RisPanel(box, 'RisTeamStrip');
RisDress(strip, 'width', '50%');
RisDress(strip, 'height', '6px');
RisDress(strip, 'horizontalAlign', 'center');
RisDress(strip, 'verticalAlign', 'bottom');
RisDress(strip, 'backgroundColor', RisVictimColor(victim.color));
} else {
RisDress(box, 'backgroundColor', bCT ? '#5d79a8' : '#a8935d');
}
RisBeam('x' + victim.xuid, victim.team_number, plotPoint);
} else {
var src = RisObjectiveSrc(objective.type);
bCT = src[1];
var icon = S.CreatePanel('Image', box, 'RisObjectiveIcon');
icon.hittest = false;
RisDress(icon, 'width', '26px');
RisDress(icon, 'height', '26px');
RisDress(icon, 'horizontalAlign', 'center');
RisDress(icon, 'verticalAlign', 'center');
try {
icon.SetImage(src[0]);
K.g.IconUtil.FallbackPng(icon, src[0].slice(0, -4));
} catch (error) {
}
}
if (!victim || victim.is_dead) {
var delta = chance - RisState.prev;
var symbol = delta < 0 ? '\u25bc' : delta > 0 ? '\u25b2' : '';
var text = chance === 100 ? RisLoc('#ris_win', 'WIN')
: chance === 0 ? RisLoc('#ris_loss', 'LOSS')
: symbol + chance + '%';
var color = chance === 100 ? '#00ff00'
: chance === 0 ? '#ff0000'
: RisChanceColor(delta);
RisDotLabel(outer, text, color);
}
if (victim && victim.is_dead) {
var skull = S.CreatePanel('Image', outer, 'RisDeath');
skull.hittest = false;
RisDress(skull, 'width', '12px');
RisDress(skull, 'height', '12px');
RisDress(skull, 'x', '27px');
RisDress(skull, 'y', '52px');
RisDress(skull, 'imgShadow', '1px 1px 1px 3px black');
K.PaintArt(skull, 'aliveskull', {size: '100% 100%'});
RisRevealBox(skull);
reveals.push(skull);
}
outer.RisRevealAll = function () {
for (var at = 0; at < reveals.length; ++at)
if (reveals[at] && reveals[at].IsValid() && reveals[at].RisReveal)
reveals[at].RisReveal();
};
RisState.prev = chance;
return outer;
};
var RisDamageRow = function (key, plotPoint) {
var outer = RisPanel(RisState.damage, 'RisDamage-' + key);
RisDress(outer, 'width', '60px');
RisDress(outer, 'height', '35px');
RisDress(outer, 'x', (plotPoint[0] - 30) + 'px');
RisDress(outer, 'verticalAlign', 'bottom');
RisRevealBox(outer);
var make = function (id, bottom, tint) {
var half = RisPanel(outer, id);
RisDress(half, 'width', '100%');
RisDress(half, 'height', '16px');
RisDress(half, 'horizontalAlign', 'center');
RisDress(half, 'verticalAlign', bottom ? 'bottom' : 'top');
RisDress(half, 'backgroundColor', tint);
var text = S.CreatePanel('Label', half, id + 'Text');
text.hittest = false;
RisDress(text, 'width', '100%');
RisDress(text, 'height', '100%');
RisDress(text, 'horizontalAlign', 'center');
RisDress(text, 'verticalAlign', 'center');
RisDress(text, 'textAlign', 'center');
RisDress(text, 'fontFamily', 'Stratum2 Bold Monodigit');
RisDress(text, 'fontSize', '12px');
RisDress(text, 'color', bottom ? '#d87b7b' : '#7bd87b');
RisDress(text, 'textShadow', '1px 1px black');
text.text = '';
return text;
};
var row = {
box: outer,
given: make('RisGiven', false, 'rgba(0,255,0,0.05)'),
taken: make('RisTaken', true, 'rgba(255,0,0,0.05)'),
hp: 0, hits: 0, back: 0, backHits: 0,
};
row.write = function () {
row.given.text = row.hp > 0 ? ('\u25b2' + row.hp + (row.hits > 1 ? ' \u00b7' + row.hits : '')) : '';
row.taken.text = row.back > 0 ? ('\u25bc' + row.back + (row.backHits > 1 ? ' \u00b7' + row.backHits : '')) : '';
};
return row;
};
var RisFindDamage = function (event, xuid) {
var records = RisValues(event.all_damage_data);
for (var at = 0; at < records.length; ++at)
if (String(records[at].other_xuid) === String(xuid))
return records[at];
return null;
};
var RisAddDamage = function (event, plotPoint) {
if (event.objective_data || !event.victim_data)
return;
var key = 'x' + event.victim_data.xuid;
var row = RisState.map[key];
if (!row) {
row = RisDamageRow(key, plotPoint);
RisState.map[key] = row;
}
var record = RisFindDamage(event, RisState.local);
if (record) {
row.hp = Math.min(100, row.hp + (Number(record.health_removed) || 0));
row.hits += Number(record.num_hits) || 0;
row.back = Math.min(100, row.back + (Number(record.return_health_removed) || 0));
row.backHits += Number(record.return_num_hits) || 0;
row.write();
}
};
var RisUpdateDamage = function (xuid, given, taken) {
var row = RisState.map['x' + xuid];
if (!row)
return;
if (given) {
row.hp = Math.min(100, row.hp + given);
row.hits += 1;
}
if (taken) {
row.back = Math.min(100, row.back + taken);
row.backHits += 1;
}
row.write();
RisDress(row.box, 'opacity', '1.0');
};
var RisSchedule = function (delay, fn) {
var gen = RisState.gen;
S.Schedule(delay, function () {
if (gen === RisState.gen)
fn();
});
};
var RisShowWinner = function () {
if (!RisState.winner)
return;
var isCT = RisState.winner === 3;
RisState.root.SetDialogVariable('ris_team', RisTeamClan(isCT));
RisState.plaqueText.text = RisLoc('#ris_wins', RisTeamClan(isCT) + ' WINS THE ROUND');
K.PaintArt(RisState.plaqueLogo, isCT ? 'teamct' : 'teamt', {size: 'contain'});
RisDress(RisState.plaque, 'opacity', '1.0');
RisSfx(RisState.localTeam === RisState.winner
? 'UIPanorama.round_report_round_won' : 'UIPanorama.round_report_round_lost');
};
var RisShow = function (msg) {
if (!msg)
return;
if (!RisState.root || !RisState.root.IsValid())
RisBuild();
if (!RisState.root)
return;
RisState.gen += 1;
RisState.local = RisXuid();
RisState.localTeam = RisTeamOf(RisState.local);
RisState.perspective = (RisState.localTeam === 2 || RisState.localTeam === 3)
? RisState.localTeam : 2;
RisState.listening = true;
RisState.map = {};
RisState.prev = 50;
RisWipe(RisState.plot);
RisWipe(RisState.beams);
RisWipe(RisState.segs);
RisWipe(RisState.damage);
var isCT = RisState.perspective === 3;
var drawColor = isCT ? RisCfg.ct + 'aa' : RisCfg.t + 'aa';
K.PaintArt(RisState.headLogo, isCT ? 'teamct' : 'teamt', {size: 'contain'});
RisState.root.SetDialogVariable('team', RisTeamClan(isCT));
RisState.headTitle.text = RisLoc('#ris_team-title', 'ROUND REPORT');
RisDress(RisState.plaque, 'opacity', '0.0');
RisDress(RisState.root, 'visibility', 'visible');
var startRaw = Number(msg.init_conditions && msg.init_conditions.terrorist_odds);
var start = isNaN(startRaw) ? 50 : startRaw;
var timeline = [];
var enemies = [];
var records = RisValues(msg.all_rer_event_data);
for (var at = 0; at < records.length; ++at) {
var victim = records[at].victim_data;
if (!victim || victim.is_dead) {
timeline.push(records[at]);
continue;
}
var isEnemy = victim.team_number !== RisState.localTeam
&& (RisState.localTeam === 2 || RisState.localTeam === 3);
if (isEnemy)
enemies.push(records[at]);
}
RisState.winner = timeline.length
? (Number(timeline[timeline.length - 1].terrorist_odds) === 100 ? 2
: Number(timeline[timeline.length - 1].terrorist_odds) === 0 ? 3 : '')
: '';
RisState.xRange = timeline.length + enemies.length + 1.5;
RisState.slice = RisCfg.reveal / RisState.xRange;
var plots = [RisPlot([0, RisOdds(start)])];
RisSchedule(0, function () {
RisStartingDot(plots[0], RisOdds(start));
});
for (var step = 0; step < timeline.length; ++step) {
var chance = RisOdds(Number(timeline[step].terrorist_odds));
plots.push(RisPlot([step + 1, chance]));
RisSchedule(step * RisState.slice, function (event, plotPoint, chance) {
var delta = chance - RisState.prev;
RisAddDamage(event, plotPoint);
RisDot(event, plotPoint, chance);
RisSfx(delta > 0 ? 'UIPanorama.round_report_odds_up'
: delta < 0 ? 'UIPanorama.round_report_odds_dn'
: 'UIPanorama.round_report_odds_none');
}.bind(this, timeline[step], plots[step + 1], chance));
}
var tailX = timeline.length;
for (var extra = 0; extra < enemies.length; ++extra) {
plots.push(RisPlot([tailX + extra + 1, 50]));
RisSchedule((tailX + extra) * RisState.slice, function (event, plotPoint) {
RisAddDamage(event, plotPoint);
RisDot(event, plotPoint, RisOdds(Number(event.terrorist_odds) || 50));
}.bind(this, enemies[extra], plots[plots.length - 1]));
}
for (var seg = 0; seg + 1 < plots.length; ++seg)
RisSegment(plots[seg], plots[seg + 1], drawColor);
for (var order = 0; order < RisState.segs.GetChildCount(); ++order) {
var child = RisState.segs.GetChild(order);
RisSchedule(order * RisState.slice, function (panel) {
if (panel && panel.IsValid() && panel.RisReveal)
panel.RisReveal();
}.bind(this, child));
}
var graphWidth = timeline.length / RisState.xRange * 100;
RisDress(RisState.guides, 'width', graphWidth + '%');
RisDress(RisState.living, 'width', (100 - graphWidth) + '%');
RisSchedule(RisCfg.reveal, function () {
RisShowWinner();
});
var freezetime = Number(RisSetting('mp_freezetime')) || 5;
var restart = Number(RisSetting('mp_round_restart_delay')) || 5;
RisSchedule(restart + freezetime - 1, function () {
RisState.listening = false;
});
};
var RisStartingDot = function (plotPoint, chance) {
var outer = RisPanel(RisState.plot, 'RisStart');
RisDress(outer, 'width', '50px');
RisDress(outer, 'height', '100px');
RisDress(outer, 'x', (plotPoint[0] - 25) + 'px');
RisDress(outer, 'y', (plotPoint[1] - 50) + 'px');
RisDress(outer, 'overflow', 'noclip');
var dot = RisPanel(outer, 'RisStartDot');
RisDress(dot, 'width', '24px');
RisDress(dot, 'height', '24px');
RisDress(dot, 'horizontalAlign', 'center');
RisDress(dot, 'verticalAlign', 'center');
RisDress(dot, 'borderRadius', '30px');
RisDress(dot, 'backgroundColor', 'gray');
var mark = S.CreatePanel('Label', dot, 'RisStartMark');
mark.hittest = false;
RisDress(mark, 'width', '100%');
RisDress(mark, 'height', '100%');
RisDress(mark, 'horizontalAlign', 'center');
RisDress(mark, 'verticalAlign', 'center');
RisDress(mark, 'textAlign', 'center');
RisDress(mark, 'fontFamily', 'Stratum2');
RisDress(mark, 'fontSize', '14px');
RisDress(mark, 'color', 'white');
RisDress(mark, 'textShadow', '0px 0px 2px black');
mark.text = '$';
RisDotLabel(outer, chance + '%', '#cccccc');
};
var RisHide = function () {
RisState.gen += 1;
RisState.listening = false;
if (RisState.root && RisState.root.IsValid())
RisDress(RisState.root, 'visibility', 'collapse');
};
if (typeof RisEvents === 'undefined') {
var RisEvents = true;
S.RegisterForUnhandledEvent('HudWinPanel_ShowRoundEndReport', function (msg) {
try {
RisShow(msg);
} catch (error) {
}
});
S.RegisterForUnhandledEvent('HudWinPanel_HideRoundEndReport', function () {
try {
RisHide();
} catch (error) {
}
});
S.RegisterForUnhandledEvent('Player_Hurt', function (attacker, victim, damage) {
if (!RisState.listening)
return;
try {
if (String(attacker) === String(RisState.local))
RisUpdateDamage(victim, Number(damage) || 0, 0);
else if (String(victim) === String(RisState.local))
RisUpdateDamage(attacker, 0, Number(damage) || 0);
} catch (error) {
}
});
S.RegisterForUnhandledEvent('Player_Death', function (xuid) {
if (!RisState.listening)
return;
try {
var outer = find('RisEvent-x' + xuid);
var death = outer && outer.FindChildTraverse('RisDeath');
if (death)
RisDress(death, 'opacity', '1.0');
} catch (error) {
}
});
}

})(); } catch (e) { K.err.push("ris: " + e); }
try { (function () {
var ScaleformPalette = [
'#F2F4F7',
'#FFFFFF',
'#C4ECFE',
'#6E9CFB',
'#F294FF',
'#FF6057',
'#FFA557',
'#FEFD55',
'#78FF51',
'#57FFBD',
'#FFADC4',
];
var TeamColorCt = '#96c8fa';
var TeamColorT = '#eabe54';
var PaletteOffset = 1;
var TeammateColorIndex = 12;
var SettingsApi = (function () {
try {
return (typeof GameInterfaceAPI !== 'undefined' && GameInterfaceAPI.GetSettingString)
? GameInterfaceAPI : null;
} catch (error) {
return null;
}
})();
var Setting = function (name) {
if (!SettingsApi)
return null;
try {
var value = SettingsApi.GetSettingString(name);
return (value === null || value === undefined || value === '') ? null : value;
} catch (error) {
return null;
}
};
var SettingNumber = function (name, fallback) {
var value = parseFloat(Setting(name));
return isFinite(value) ? value : fallback;
};
var HudColorIndex = function () {
var fromConvar = parseInt(Setting('cl_hud_color'), 10);
if (isFinite(fromConvar))
return fromConvar;
for (var at = contextPanel; at; at = at.GetParent())
for (var index = 0; index <= TeammateColorIndex; ++index)
if (at.BHasClass('csgo-hud__color-' + index))
return index;
return 0;
};
var TeamTint = function () {
if (GameStateAPI.GetPlayerTeamName(GameStateAPI.GetHudPlayerXuid()) === 'TERRORIST')
return TeamColorT;
return TeamColorCt;
};
var HudColor = function (index) {
if (index === TeammateColorIndex) {
var mine = GameStateAPI.GetPlayerColor(GameStateAPI.GetHudPlayerXuid());
return /^#[0-9a-f]{6}$/i.test(mine) ? mine : TeamTint();  // only competitive modes have player colors
}
var slot = index - PaletteOffset;
if (slot < 0 || slot >= ScaleformPalette.length)
return TeamTint();
return ScaleformPalette[slot];
};
var RadarBorderAlpha = '19';
var DashboardTextAlpha = 'B2';
var RadarBorderWidth = '2px';
var RadarBorderOpacity = '0.50';
var ApplyRadarBorders = function (hex) {
var painted = 0;
for (var id of ['Radar__Round--Border', 'Radar__Square--Border']) {
var border = find(id);
if (!border)
continue;
sty(border).borderRadius = (id === 'Radar__Round--Border') ? '50% / 50%' : '0';
sty(border).borderWidth = RadarBorderWidth;
sty(border).borderStyle = 'solid';
sty(border).borderColor = hex + RadarBorderAlpha;
sty(border).opacity = RadarBorderOpacity;
++painted;
}
return painted;
};
var TintNeutralText = true;
var NeutralTextIds = [
'MoneyText',
'AmmoClip',
'AmmoSlash',
'AmmoCount',
];
var TintClass = 'hud-colored';
var TintFillIds = ['HAHealthFill', 'HAArmorFill'];
var TintWashIds = ['AmmoMag', 'HAHealthIcon', 'HAArmorIcon'];
K.g.HudTextColor = (typeof K.g.HudTextColor === 'undefined') ? '#ffffff' : K.g.HudTextColor;
var ApplyTextColor = function (hex) {
var painted = 0;
var paint = function (panel) {
if (!panel)
return;
if (panel.TextColor === hex)
return;
panel.TextColor = hex;
sty(panel).color = hex;
++painted;
};
for (var id of NeutralTextIds)
paint(find(id));
for (var opted of contextPanel.FindChildrenWithClassTraverse(TintClass))
paint(opted);
return painted;
};
var ApplyFillColor = function (hex) {
var painted = 0;
for (var id of TintFillIds) {
var fill = find(id);
if (!fill || fill.BHasClass('ha-critical') || fill.FillColor === hex)
continue;
fill.FillColor = hex;
sty(fill).backgroundColor = hex;
++painted;
}
return painted;
};
var ApplyWashColor = function (hex) {
var painted = 0;
for (var id of TintWashIds) {
var image = find(id);
if (!image || image.WashColor === hex)
continue;
image.WashColor = hex;
sty(image).washColor = hex;
++painted;
}
return painted;
};
var PlateAlphaFallback = 1.0;
K.g.PlateAlphaValue = (typeof K.g.PlateAlphaValue === 'undefined') ? 1.0 : K.g.PlateAlphaValue;
var ApplyPlateAlpha = function (alpha) {
if (typeof K.PaintArt === 'undefined')
return 0;
var painted = 0;
var repaint = function (panel, token, extra) {
if (panel && K.PaintArt(panel, token, extra))
++painted;
};
var text = String(alpha);
repaint(find('DashboardLabel'), 'topleft', {opacity: text});
var health = find('HAHealth');
if (health && !health.BHasClass('ha-critical')) {
var hpSize = (typeof K.g.HaBox !== 'undefined' && K.g.HaBox && K.g.HaBox.hpBgSize) || undefined;
repaint(health, 'hpplate', hpSize ? {size: hpSize, opacity: text} : {opacity: text});
}
repaint(find('HAArmor'), 'armorplate', {opacity: text});
repaint(find('Ammo'), 'ammoplate', {opacity: text});
if (typeof K.g.PlateImgOpacity !== 'undefined')
K.g.PlateImgOpacity = text;
return painted;
};
var SettingsPollSeconds = 0.5;
var LastHudColor = null;
var LastPlateAlpha = null;
var SettingsSaid = {};
var ApplySettings = function (why) {
var index = HudColorIndex();
var hex = HudColor(index);
var textHex = hex;
K.g.HudTextColor = textHex;
var alpha = SettingNumber('cl_hud_radar_background_alpha', PlateAlphaFallback);
alpha = Math.max(0, Math.min(1, alpha));
var stamp = hex + '|' + textHex;
var colorChanged = stamp !== LastHudColor;
var alphaChanged = alpha !== LastPlateAlpha;
if (!colorChanged && !alphaChanged && why === 'poll')
return;
var said = SettingsSaid;
var failed = null;
var section = function (name, fn) {
try {
return fn();
} catch (error) {
if (!said[name]) {
said[name] = true;
}
failed = failed ? failed + ',' + name : name;
return null;
}
};
var borders = section('radar', function () {
return ApplyRadarBorders(hex);
});
section('location', function () {
var dashboard = find('DashboardLabel');
if (dashboard)
sty(dashboard).color = hex + DashboardTextAlpha;
return true;
});
var tinted = section('text', function () {
return ApplyTextColor(textHex);
});
var fills = section('fills', function () {
return ApplyFillColor(textHex);
});
var washes = section('wash', function () {
return ApplyWashColor(textHex);
});
var plate = alphaChanged
? section('plates', function () {
K.g.PlateAlphaValue = alpha;
var painted = ApplyPlateAlpha(alpha);
if (typeof K.g.MoneyApplyAlpha === 'function')
K.g.MoneyApplyAlpha(alpha);
return painted;
})
: null;
if (!failed) {
LastHudColor = stamp;
LastPlateAlpha = alpha;
}
};
var SettingsGeneration = (typeof SettingsGeneration === 'undefined' ? 0 : SettingsGeneration) + 1;
var SettingsTick = function (generation, why) {
if (generation !== SettingsGeneration)
return;
try {
ApplySettings(why);
} catch (error) {
}
S.Schedule(SettingsPollSeconds, function () {
SettingsTick(generation, 'poll');
});
};
S.Schedule(0.0, (function (generation) {
return function () {
SettingsTick(generation, 'load');
};
})(SettingsGeneration));

})(); } catch (e) { K.err.push("settings: " + e); }
return K.err.length ? K.err.join(" / ") : 1;
//#
var K = $.GetContextPanel().mvSf; if (!K || !K.live) return 0;
var S = K.S, contextPanel = K.C, sty = K.sty, addC = K.addC, remC = K.remC, setC = K.setC, move = K.move, before = K.before, find = K.find;
try { (function () {
var Sp = {
width: 522,
height: 99,
bottom: 68 - 16,
plateOpacity: '0.6',
avatar: 78,
avatarTop: 1,
avatarInset: 3,
avatarBg: 'gradient( linear, 0% 0%, 0% 100%, from( #666666 ), to( #181818 ) )',
nameSize: 26,
nameLeft: 83,
nameLift: 20,
nameRight: 20,
nameCt: '#88a4d1',
nameT: '#d4c072',
nameNone: '#ffffff',
stripHeight: 24,
stripBg: 'gradient( linear, 0% 0%, 100% 0%, from( #00000000 ), color-stop( 0.26, #00000000 ),' + ' color-stop( 0.45, #00000079 ), to( #00000079 ) )',
weaponSize: 18,
weaponRight: 9,
weaponBottom: 1,
fade: 0.2,
park: -3000,
};
var SpBorrow = {id: 'HudSpecplayer__Avatar'};
var SpSources = {name: {cls: 'HudSpecplayer__player-name'}, weapon: {id: 'WeaponNameLabel'}};
var SpFailures = (typeof SpFailures === 'undefined' ? {} : SpFailures);
var SpSet = function (panel, property, value) {
if (!panel)
return;
try {
sty(panel)[property] = value;
} catch (error) {
if (!SpFailures[property]) {
SpFailures[property] = true;
}
}
};
var SpFind = function (root, want) {
if (!root)
return null;
return want.id ? root.FindChildTraverse(want.id)
: root.FindChildrenWithClassTraverse(want.cls)[0] || null;
};
var SpTeam = function (from) {
for (var at = from; at; at = at.GetParent()) {
if (at.BHasClass('HUD--team--ct'))
return 'ct';
if (at.BHasClass('HUD--team--terrorist'))
return 't';
}
return null;
};
var SpWatching = function (owner) {
if (owner.FindChildrenWithClassTraverse('HudSpecplayerRoot--visible').length)
return true;
for (var at = owner; at; at = at.GetParent())
if (at.BHasClass('HUD--spectating-target'))
return true;
return false;
};
var SpHudDiffers = function () {
try {
var local = GameStateAPI.GetLocalPlayerXuid();
var hud = GameStateAPI.GetHudPlayerXuid();
return !!(hud && String(hud) !== String(local));
} catch (error) {
return false;
}
};
var SpOwner = find('jsHudHealthArmorAmmoMore');
var SpRelease = function (host, fallbackParent) {
if (!host)
return;
var strays = host.FindChildrenWithClassTraverse('spec-borrowed');
for (var at = 0; at < strays.length; ++at) {
try {
move(strays[at], fallbackParent);
} catch (error) {
}
}
};
var SpOld = SpOwner ? SpOwner.FindChildTraverse('Spec') : null;
if (SpOld) {
var SpCircle = SpOwner.FindChildrenWithClassTraverse('hud-HA-center__circle')[0];
SpRelease(SpOld, SpCircle || SpOwner);
SpOld.DeleteAsync(0);
}
var SpOldNote = find('SpecDebug');
if (SpOldNote)
SpOldNote.DeleteAsync(0);
var SpVoid = find('SpecVoid');
if (!SpVoid && SpOwner) {
SpVoid = S.CreatePanel('Panel', SpOwner, 'SpecVoid');
SpVoid.hittest = false;
SpSet(SpVoid, 'width', '0px');
SpSet(SpVoid, 'height', '0px');
SpSet(SpVoid, 'visibility', 'collapse');
}
var SpBuild = function (owner) {
var plate = S.CreatePanel('Panel', contextPanel, 'Spec');
plate.hittest = false;
plate.hittestchildren = false;
SpSet(plate, 'width', Sp.width + 'px');
SpSet(plate, 'height', Sp.height + 'px');
SpSet(plate, 'horizontalAlign', 'center');
SpSet(plate, 'verticalAlign', 'bottom');
SpSet(plate, 'marginBottom', Sp.bottom + 'px');
SpSet(plate, 'zIndex', '20');
SpSet(plate, 'overflow', 'noclip');
SpSet(plate, 'opacity', '0.0');
plate.SpUp = false;
SpSet(plate, 'transitionProperty', 'opacity');
SpSet(plate, 'transitionDuration', Sp.fade + 's');
SpSet(plate, 'transitionTimingFunction', 'ease-in-out');
K.PaintArt(plate, 'gotvct', {opacity: Sp.plateOpacity});
var SpStrip = S.CreatePanel('Panel', plate, 'SpecStrip');
SpStrip.hittest = false;
SpSet(SpStrip, 'width', '100%');
SpSet(SpStrip, 'height', Sp.stripHeight + 'px');
SpSet(SpStrip, 'horizontalAlign', 'right');
SpSet(SpStrip, 'verticalAlign', 'bottom');
SpSet(SpStrip, 'backgroundColor', Sp.stripBg);
var SpFrame = S.CreatePanel('Panel', plate, 'SpecAvatar');
SpFrame.hittest = false;
SpSet(SpFrame, 'width', Sp.avatar + 'px');
SpSet(SpFrame, 'height', Sp.avatar + 'px');
SpSet(SpFrame, 'horizontalAlign', 'left');
SpSet(SpFrame, 'verticalAlign', 'top');
SpSet(SpFrame, 'marginTop', Sp.avatarTop + 'px');
SpSet(SpFrame, 'backgroundColor', Sp.avatarBg);
SpReclaimAvatar(owner, plate);
var SpNameLabel = S.CreatePanel('Label', plate, 'SpecName');
SpNameLabel.hittest = false;
addC(SpNameLabel, 'additive');
SpSet(SpNameLabel, 'width', '100%');
SpSet(SpNameLabel, 'maxWidth', (Sp.width - Sp.nameLeft - Sp.nameRight) + 'px');
SpSet(SpNameLabel, 'height', (Sp.nameSize + 4) + 'px');
SpSet(SpNameLabel, 'horizontalAlign', 'left');
SpSet(SpNameLabel, 'verticalAlign', 'center');
SpSet(SpNameLabel, 'marginLeft', Sp.nameLeft + 'px');
SpSet(SpNameLabel, 'marginBottom', Sp.nameLift + 'px');
SpSet(SpNameLabel, 'textAlign', 'left');
SpSet(SpNameLabel, 'fontFamily', 'Stratum2');
SpSet(SpNameLabel, 'fontWeight', 'bold');
SpSet(SpNameLabel, 'fontSize', Sp.nameSize + 'px');
SpSet(SpNameLabel, 'lineHeight', Sp.nameSize + 'px');
SpSet(SpNameLabel, 'letterSpacing', '0px');
SpSet(SpNameLabel, 'color', Sp.nameNone);
SpSet(SpNameLabel, 'textOverflow', 'ellipsis');
var SpWeaponLabel = S.CreatePanel('Label', plate, 'SpecWeapon', {html: 'true'});
SpWeaponLabel.hittest = false;
SpSet(SpWeaponLabel, 'width', (Sp.width - Sp.nameLeft) + 'px');
SpSet(SpWeaponLabel, 'horizontalAlign', 'right');
SpSet(SpWeaponLabel, 'verticalAlign', 'center');
SpSet(SpWeaponLabel, 'marginBottom', Sp.weaponBottom + 'px');
SpSet(SpWeaponLabel, 'paddingRight', Sp.weaponRight + 'px');
SpSet(SpWeaponLabel, 'textAlign', 'right');
SpSet(SpWeaponLabel, 'fontFamily', 'Stratum2');
SpSet(SpWeaponLabel, 'fontWeight', 'normal');
SpSet(SpWeaponLabel, 'fontSize', Sp.weaponSize + 'px');
SpSet(SpWeaponLabel, 'lineHeight', Sp.weaponSize + 'px');
SpSet(SpWeaponLabel, 'letterSpacing', '0px');
SpSet(SpWeaponLabel, 'color', Sp.nameNone);
SpSet(SpWeaponLabel, 'textOverflow', 'ellipsis');
return plate;
};
var SpRead = function (owner, want) {
var panel = SpFind(owner, want);
if (!panel)
return '';
var text = panel.text || '';
var first = text.charAt(0);
return (first === '{' || first === '#') ? '' : text;
};
var SpMarkup = function (text) {
return text.replace(/<img[^>]*>/gi, '').replace(/\s+/g, ' ').trim();
};
var SpReclaimAvatar = function (owner, plate) {
var frame = plate ? plate.FindChildTraverse('SpecAvatar') : null;
var avatar = SpFind(owner, SpBorrow);
if (!avatar || !frame)
return;
if (avatar.GetParent() !== frame) {
if (!avatar.SpHome || !avatar.SpHome.IsValid())
avatar.SpHome = avatar.GetParent();
addC(avatar, 'spec-borrowed');
move(avatar, frame);
}
var faces = avatar.FindChildrenWithClassTraverse('HudSpecplayerRoot__avatar');
var face = Sp.avatar - 2 * Sp.avatarInset;
for (var at = 0; at < faces.length; ++at) {
SpSet(faces[at], 'width', face + 'px');
SpSet(faces[at], 'height', face + 'px');
SpSet(faces[at], 'borderRadius', '0px');
}
};
var SpParkStock = function (owner) {
if (SpVoid && !SpVoid.IsValid())
SpVoid = find('SpecVoid');
if (!SpVoid && SpOwner && SpOwner.IsValid()) {
SpVoid = S.CreatePanel('Panel', SpOwner, 'SpecVoid');
SpVoid.hittest = false;
SpSet(SpVoid, 'width', '0px');
SpSet(SpVoid, 'height', '0px');
SpSet(SpVoid, 'visibility', 'collapse');
}
if (!SpVoid)
return;
for (var victim of ['jsHudSpecplayer__Bg', 'HudHighlightClip']) {
var panel = owner.FindChildTraverse(victim);
if (panel && panel.GetParent() !== SpVoid) {
move(panel, SpVoid);
}
if (panel) {
SpSet(panel, 'visibility', 'collapse');
SpSet(panel, 'y', Sp.park + 'px');
}
}
};
if (SpOwner)
SpBuild(SpOwner);
var SpGeneration = (typeof SpGeneration === 'undefined' ? 0 : SpGeneration) + 1;
var SpTick = function (generation) {
if (generation !== SpGeneration)
return;
try {
SpWatch();
} catch (error) {
}
S.Schedule(0.25, function () {
SpTick(generation);
});
};
var SpWatch = function () {
var owner = find('jsHudHealthArmorAmmoMore');
if (!owner)
return;
var plate = find('Spec');
if (!plate || !plate.IsValid())
plate = SpBuild(owner);
var watching = SpWatching(owner) || SpHudDiffers();
if (plate) {
if (plate.SpUp !== watching) {
plate.SpUp = watching;
SpSet(plate, 'opacity', watching ? '1.0' : '0.0');
}
if (!watching)
return;
var name = SpRead(owner, SpSources.name);
var weapon = SpMarkup(SpRead(owner, SpSources.weapon));
var team = SpTeam(owner);
var nameLabel = plate.FindChildTraverse('SpecName');
if (nameLabel && nameLabel.text !== name)
nameLabel.text = name;
var weaponLabel = plate.FindChildTraverse('SpecWeapon');
if (weaponLabel && weaponLabel.SpWeaponText !== weapon) {
weaponLabel.SpWeaponText = weapon;
weaponLabel.text = weapon;
}
if (plate.SpSide !== team) {
plate.SpSide = team;
K.PaintArt(plate, team === 't' ? 'gotvt' : 'gotvct', {opacity: Sp.plateOpacity});
if (nameLabel)
SpSet(nameLabel, 'color', team === 'ct' ? Sp.nameCt
: (team === 't' ? Sp.nameT : Sp.nameNone));
}
}
try {
SpParkStock(owner);
} catch (error) {
}
try {
SpReclaimAvatar(owner, plate);
} catch (error) {
}
};
SpTick(SpGeneration);

})(); } catch (e) { K.err.push("specpanel: " + e); }
try { (function () {
K.g.TeamColor = (function () {
var Fallback = ['100,100,100', '199,187,139', '168,122,224', '116,172,87', '103,167,244', '234,124,68'];
var Convar = function (name) {
try {
return GameInterfaceAPI.GetSettingString(name);
} catch (error) {
return '';
}
};
var AsRGB = function (raw, fallback) {
if (raw && String(raw).indexOf(' ') >= 0)
return String(raw).split(' ').join(',');
return fallback;
};
var colorRGB = [
Fallback[0],
AsRGB(Convar('cl_teammate_color_1'), Fallback[1]),
AsRGB(Convar('cl_teammate_color_2'), Fallback[2]),
AsRGB(Convar('cl_teammate_color_3'), Fallback[3]),
AsRGB(Convar('cl_teammate_color_4'), Fallback[4]),
AsRGB(Convar('cl_teammate_color_5'), Fallback[5]),
];
var GetTeamColor = function (index) {
var at = Number(index);
if (at >= 0 && at <= 4)
return colorRGB[at + 1];
return colorRGB[0];
};
var GetTeamColorCss = function (index) {
return 'rgb(' + GetTeamColor(index) + ')';
};
return {
GetTeamColor: GetTeamColor,
GetTeamColorCss: GetTeamColorCss,
};
})();

})(); } catch (e) { K.err.push("teamcolor: " + e); }
try { (function () {
if (typeof CounterGeneration !== 'undefined')
++CounterGeneration;
if (typeof CounterOnEvent === 'function')
CounterOnEvent = function () {};
(function () {
var previous = contextPanel.SfTeamCounterRuntime;
if (previous && previous.dispose)
previous.dispose();
var runtime = {active: true, timer: null, events: []};
contextPanel.SfTeamCounterRuntime = runtime;
runtime.dispose = function () {
runtime.active = false;
if (runtime.timer !== null) {
S.CancelScheduled(runtime.timer);
runtime.timer = null;
}
for (var event of runtime.events)
S.UnregisterForUnhandledEvent(event.name, event.handle);
runtime.events = [];
};
var TcRoot = function (counter) {
return counter || find('HudTeamCounter');
};
var SetFailures = {};
var Set = function (panel, property, value) {
if (!runtime.active || contextPanel.SfTeamCounterRuntime !== runtime)
return;
try {
if (sty(panel)[property] !== value)
sty(panel)[property] = value;
} catch (error) {
if (!SetFailures[property]) {
SetFailures[property] = true;
}
}
};
var Tc = {
plate: '#000000d4',
timerSize: '23px',
scoreSize: '22px',
scoreCt: '#6f9ec4',
scoreT: '#b99636',
scoreGap: '1px',
aliveWidth: '55px',
aliveHeight: '55px',
aliveGap: '3px',
countSize: '40px',
aliveTextSize: '13px',
aliveTextColor: '#999999',
timerHeight: '27px',
scoreRowHeight: '27px',
scoreBgHeight: '27px',
scoreBgTop: '1px',
columnWidth: 75,
bombY: '-16px',
bombHeight: '84px',
};
var ChromeClasses = ['equipinfo__bg-container', 'equipinfo__container', 'healthbar-container',
'healthbar__bg', 'healthbar__health-number', 'equipinfo__row--health', 'AvatarL__HealthBar',
'AvatarL_BG', 'AvatarL__name', 'prdr__root'];
var ChromeIds = ['PlayerCount'];
var HideChrome = function (counter) {
var root = TcRoot(counter);
if (!root)
return;
for (var group of ChromeClasses) {
var panels = root.FindChildrenWithClassTraverse(group);
for (var at = 0; at < panels.length; ++at) {
Set(panels[at], 'visibility', 'collapse');
remC(panels[at], group);
}
}
for (var id of ChromeIds) {
var panel = root.FindChildTraverse(id);
if (panel)
Set(panel, 'visibility', 'collapse');
}
};
var StyleScore = function (counter) {
var root = TcRoot(counter);
if (!root)
return;
var timer = root.FindChildTraverse('TimerText');
if (timer) {
Set(timer, 'fontFamily', 'Stratum2 Bold Monodigit');
Set(timer, 'fontSize', Tc.timerSize);
Set(timer, 'color', '#ffffff');
}
var timerBox = root.FindChildTraverse('Timer');
if (timerBox)
Set(timerBox, 'backgroundColor', Tc.plate);
var gameTime = root.FindChildTraverse('GameTime');
if (gameTime)
Set(gameTime, 'height', Tc.timerHeight);
var gap = parseInt(Tc.scoreGap, 10) || 0;
var compact = root.BHasClass('counter-compact');
var compactHeight = parseInt(Tc.timerHeight, 10) + gap + parseInt(Tc.scoreRowHeight, 10);
var scoreBgRight = Math.floor((Tc.columnWidth - gap) / 2);
var scoreBgLeft = Tc.columnWidth - gap - scoreBgRight;
var column = root.FindChildTraverse('ScoreAndTimeAndBomb');
if (column) {
Set(column, 'width', Tc.columnWidth + 'px');
Set(column, 'height', compact ? compactHeight + 'px' : 'fit-children');
Set(column, 'verticalAlign', 'top');
Set(column, 'marginBottom', compact ? '0px' : '4px');
}
var scoreAndTime = root.FindChildTraverse('ScoreAndTime');
if (scoreAndTime)
Set(scoreAndTime, 'height', compact ? compactHeight + 'px' : 'fit-children');
if (timer)
Set(timer, 'width', (Tc.columnWidth - 2) + 'px');
for (var side of [['ScoreCT', Tc.scoreCt], ['ScoreT', Tc.scoreT]]) {
var score = root.FindChildTraverse(side[0]);
if (!score)
continue;
Set(score, 'fontFamily', 'Stratum2 Bold Monodigit');
Set(score, 'fontSize', Tc.scoreSize);
Set(score, 'color', side[1]);
remC(score, 'additive');
}
for (var bgSide of [['GameScore__BGL', 'marginRight', scoreBgLeft], ['GameScore__BGR', 'marginLeft', scoreBgRight]])
for (var bg of root.FindChildrenWithClassTraverse(bgSide[0])) {
Set(bg, 'backgroundColor', Tc.plate);
Set(bg, bgSide[1], Tc.scoreGap);
Set(bg, 'height', Tc.scoreBgHeight);
Set(bg, 'marginTop', Tc.scoreBgTop);
Set(bg, 'width', bgSide[2] + 'px');
}
var scoreRow = root.FindChildTraverse('GameScore');
if (scoreRow) {
Set(scoreRow, 'marginTop', Tc.scoreGap);
Set(scoreRow, 'height', Tc.scoreRowHeight);
}
var bombStatus = root.FindChildTraverse('BombStatus');
if (bombStatus) {
Set(bombStatus, 'y', Tc.bombY);
Set(bombStatus, 'height', Tc.bombHeight);
}
};
var CountSide = function (box, counter) {
for (var at = box; at && at !== counter; at = at.GetParent()) {
if (at.BHasClass('team__large_container--left'))
return 'left';
if (at.BHasClass('team__large_container--right'))
return 'right';
}
return null;
};
var StyleCompact = function (counter, compact) {
var root = TcRoot(counter);
if (!root)
return;
for (var rowId of ['TeamLargeCT', 'TeamLargeT']) {
var row = root.FindChildTraverse(rowId);
if (row)
Set(row, 'visibility', compact ? 'collapse' : 'visible');
}
var boxes = root.FindChildrenWithClassTraverse('TeamLarge__PlayerCount');
for (var fresh = 0; fresh < boxes.length; ++fresh) {
var side = CountSide(boxes[fresh], root);
if (!side)
continue;
addC(boxes[fresh], side === 'left' ? 'alive-ct' : 'alive-t');
remC(boxes[fresh], 'TeamLarge__PlayerCount');
}
var sides = [['alive-ct', 'alivect', 'right'], ['alive-t', 'alivet', 'left']];
for (var pair of sides) {
var found = root.FindChildrenWithClassTraverse(pair[0]);
for (var at = 0; at < found.length; ++at) {
var box = found[at];
var parent = box.GetParent();
var direct = parent && (parent.BHasClass('horizontal-align-right')
|| parent.BHasClass('team__large_container--left')
|| parent.BHasClass('team__large_container--right')
|| (parent.GetParent() && (parent.GetParent().BHasClass('team__large_container--left')
|| parent.GetParent().BHasClass('team__large_container--right'))));
if (!direct) {
Set(box, 'visibility', 'collapse');
continue;
}
Set(box, 'visibility', 'visible');
Set(box, 'width', Tc.aliveWidth);
Set(box, 'height', (parseInt(Tc.timerHeight, 10) + (parseInt(Tc.scoreGap, 10) || 0)
+ parseInt(Tc.scoreRowHeight, 10)) + 'px');
Set(box, 'horizontalAlign', pair[2]);
Set(box, 'verticalAlign', 'top');
Set(box, 'marginLeft', Tc.aliveGap);
Set(box, 'marginRight', Tc.aliveGap);
Set(box, 'opacity', compact ? '1.0' : '0.0');
K.PaintArt(box, pair[1]);
Set(box, 'fontFamily', 'Stratum2 Bold Monodigit');
Set(box, 'fontSize', Tc.countSize);
Set(box, 'color', '#ffffff');
Set(box, 'textShadow', '0px 0px 2px 4.0 #000000');
Set(box, 'textAlign', 'center');
Set(box, 'paddingTop', '2px');
for (var alive of box.Children()) {
Set(alive, 'fontFamily', 'Stratum2');
Set(alive, 'fontWeight', 'light');
Set(alive, 'fontSize', Tc.aliveTextSize);
Set(alive, 'color', Tc.aliveTextColor);
Set(alive, 'opacity', '0.57');
Set(alive, 'textShadow', '1px 1px 1px 2.0 #000000');
Set(alive, 'textAlign', 'center');
Set(alive, 'horizontalAlign', 'center');
Set(alive, 'verticalAlign', 'top');
Set(alive, 'marginTop', '37px');
Set(alive, 'marginLeft', '0px');
Set(alive, 'marginRight', '0px');
Set(alive, 'height', '14px');
Set(alive, 'width', '100%');
}
}
}
};
var TileTeam = function (tile, counter) {
for (var at = tile; at && at !== counter; at = at.GetParent()) {
if (at.id === 'TeamLargeCT')
return 'ct';
if (at.id === 'TeamLargeT')
return 't';
}
return null;
};
var StyleAvatars = function (counter) {
var root = TcRoot(counter);
if (!root)
return;
var tiles = root.FindChildrenWithClassTraverse('AvatarLargeSnippet');
for (var at = 0; at < tiles.length; ++at) {
var tile = tiles[at];
var team = TileTeam(tile, root);
var imageBg = tile.FindChildTraverse('AvatarL__ImageBG');
if (imageBg && team) {
Set(imageBg, 'border', '0px solid #00000000');
K.PaintArt(imageBg, team === 'ct' ? 'teamct' : 'teamt',
{size: '92% 86%', position: '50% 25%'});
}
var skull = tile.FindChildTraverse('Skull');
if (skull)
K.PaintArt(skull, 'aliveskull');
}
};
var CounterApply = function () {
if (!runtime.active || contextPanel.SfTeamCounterRuntime !== runtime)
return;
var counter = find('HudTeamCounter');
if (!counter)
return;
var compact = counter.BHasClass('PlayerCountInsteadOfAvatars');
if (counter.BHasClass('counter-compact') !== compact) {
if (compact)
addC(counter, 'counter-compact');
else
remC(counter, 'counter-compact');
}
StyleScore(counter);
StyleCompact(counter, compact);
StyleAvatars(counter);
HideChrome(counter);
};
var CounterTick = function () {
if (!runtime.active || contextPanel.SfTeamCounterRuntime !== runtime)
return;
try {
CounterApply();
} catch (error) {
}
runtime.timer = S.Schedule(0.25, CounterTick);
};
var CounterOnEvent = function () {
if (!runtime.active || contextPanel.SfTeamCounterRuntime !== runtime)
return;
if (runtime.timer !== null)
S.CancelScheduled(runtime.timer);
CounterTick();
};
for (var eventName of ['OnRoundStart', 'OnRoundFreezeTimeEnd', 'Player_Death']) {
runtime.events.push({
name: eventName,
handle: S.RegisterForUnhandledEvent(eventName, CounterOnEvent)
});
}
CounterTick();
})();

})(); } catch (e) { K.err.push("teamcounter: " + e); }
try { (function () {
var VoiceGeneration = (typeof VoiceGeneration === 'undefined' ? 0 : VoiceGeneration) + 1;
var VoiceDress = function (notice) {
var texts = notice.FindChildrenWithClassTraverse('VoiceText');
for (var at = 0; at < texts.length; ++at) {
try {
sty(texts[at]).color = '#7099DA';
sty(texts[at]).fontSize = '22px';
sty(texts[at]).fontWeight = 'medium';
sty(texts[at]).letterSpacing = '0px';
sty(texts[at]).textShadow = '1px 1px 0px #000000';
} catch (error) {
return;
}
}
};
var VoiceTick = function (generation) {
if (generation !== VoiceGeneration)
return;
try {
var host = find('VoicePanel');
if (host) {
var notices = host.FindChildrenWithClassTraverse('VoiceNotice');
for (var at = 0; at < notices.length; ++at) {
if (!notices[at].BHasClass('dressed')) {
addC(notices[at], 'dressed');
VoiceDress(notices[at]);
}
}
}
} catch (error) {
}
S.Schedule(0.25, function () {
VoiceTick(generation);
});
};
S.Schedule(0.25, (function (generation) {
return function () {
VoiceTick(generation);
};
})(VoiceGeneration));

})(); } catch (e) { K.err.push("voice: " + e); }
try { (function () {
var VoteBox = {
width: '330px',
baseBg: '#171717',
headerBg: 'gradient( linear, 0% 0%, 100% 0%, from( #313131 ), color-stop( 0.4, #313131 ),'
+ ' to( #171717 ) )',
headerBorder: '2px solid #171717',
headerPadding: '6px 0px 7px 8px',
headerIconWidth: '29px',
headerIconHeight: '28px',
headerLabelSize: '21px',
bodyBg: '#171717',
bodyLabelColor: '#cfcdaa',
bodyLabelSize: '20px',
bodyLabelLine: '22px',
boxesHeight: '94px',
boxHeight: '43px',
boxBg: 'gradient( linear, 0% 0%, 100% 0%, from( #383838 ), color-stop( 0.5, #363636 ),'
+ ' to( #272727 ) )',
countSize: '34px',
yesColor: 'green',
noColor: 'red',
footerBg: '#000000FD',
footerSize: '25px',
};
var VoteSet = function (panel, property, value) {
if (!panel)
return;
try {
sty(panel)[property] = value;
} catch (error) {
}
};
var VoteKillDots = function (panel, depth) {
if (!panel || depth > 12)
return;
VoteSet(panel, 'backgroundImage', 'none');
VoteSet(panel, 'backgroundImgOpacity', '0');
var kids = panel.Children();
for (var kid = 0; kid < kids.length; ++kid)
VoteKillDots(kids[kid], depth + 1);
};
var VoteDress = function (root) {
VoteSet(root, 'backgroundColor', VoteBox.baseBg);
VoteSet(root, 'worldBlur', 'none');
VoteSet(root, 'boxShadow', '0px 0px 1px 0px #ffffff30');
VoteKillDots(root, 0);
var VoteHeaders = root.FindChildrenWithClassTraverse('hud-vote-header');
for (var VoteHeaderAt = 0; VoteHeaderAt < VoteHeaders.length; ++VoteHeaderAt) {
var VoteHeader = VoteHeaders[VoteHeaderAt];
VoteSet(VoteHeader, 'backgroundColor', VoteBox.headerBg);
VoteSet(VoteHeader, 'borderTop', VoteBox.headerBorder);
VoteSet(VoteHeader, 'borderLeft', VoteBox.headerBorder);
VoteSet(VoteHeader, 'borderRight', VoteBox.headerBorder);
VoteSet(VoteHeader, 'padding', VoteBox.headerPadding);
var VoteIcon = VoteHeader.FindChildTraverse('VoteHeaderIcon');
if (VoteIcon) {
VoteSet(VoteIcon, 'width', VoteBox.headerIconWidth);
VoteSet(VoteIcon, 'height', VoteBox.headerIconHeight);
VoteSet(VoteIcon, 'brightness', '1.3');
if (VoteHeader.BHasClass('vote-header-passed'))
K.PaintArt(VoteIcon, 'yesvote', {size: 'contain'});
else if (VoteHeader.BHasClass('vote-header-failed'))
K.PaintArt(VoteIcon, 'novote', {size: 'contain'});
}
var VoteHeaderLabels = VoteHeader.FindChildrenWithClassTraverse('hud-vote-header__label');
for (var VoteLabelAt = 0; VoteLabelAt < VoteHeaderLabels.length; ++VoteLabelAt) {
VoteSet(VoteHeaderLabels[VoteLabelAt], 'fontSize', VoteBox.headerLabelSize);
VoteSet(VoteHeaderLabels[VoteLabelAt], 'letterSpacing', '0px');
VoteSet(VoteHeaderLabels[VoteLabelAt], 'fontWeight', 'normal');
}
}
var VoteBodies = root.FindChildrenWithClassTraverse('hud-vote-body');
for (var VoteBodyAt = 0; VoteBodyAt < VoteBodies.length; ++VoteBodyAt) {
var VoteBody = VoteBodies[VoteBodyAt];
VoteSet(VoteBody, 'backgroundColor', VoteBox.bodyBg);
if (VoteBody.BHasClass('additive'))
remC(VoteBody, 'additive');
var VoteDescs = VoteBody.FindChildrenWithClassTraverse('hud-vote-body__label');
for (var VoteDescAt = 0; VoteDescAt < VoteDescs.length; ++VoteDescAt) {
VoteSet(VoteDescs[VoteDescAt], 'color', VoteBox.bodyLabelColor);
VoteSet(VoteDescs[VoteDescAt], 'fontSize', VoteBox.bodyLabelSize);
VoteSet(VoteDescs[VoteDescAt], 'lineHeight', VoteBox.bodyLabelLine);
VoteSet(VoteDescs[VoteDescAt], 'letterSpacing', '0px');
VoteSet(VoteDescs[VoteDescAt], 'fontWeight', 'normal');
}
VoteDressBox(VoteBody.FindChildrenWithClassTraverse('hud-vote-yesbox')[0], VoteBox.yesColor,
'yesvote');
VoteDressBox(VoteBody.FindChildrenWithClassTraverse('hud-vote-nobox')[0], VoteBox.noColor,
'novote');
var VoteColumn = VoteBody.FindChildrenWithClassTraverse('hud-vote-boxes')[0];
if (VoteColumn) {
VoteSet(VoteColumn, 'horizontalAlign', 'right');
VoteSet(VoteColumn, 'height', VoteBox.boxesHeight);
VoteSet(VoteColumn, 'flowChildren', 'down');
}
}
var VoteFooters = root.FindChildrenWithClassTraverse('hud-vote-footer');
for (var VoteFooterAt = 0; VoteFooterAt < VoteFooters.length; ++VoteFooterAt) {
VoteSet(VoteFooters[VoteFooterAt], 'backgroundColor', VoteBox.footerBg);
if (VoteFooters[VoteFooterAt].BHasClass('additive'))
remC(VoteFooters[VoteFooterAt], 'additive');
var VoteFooterLabels = VoteFooters[VoteFooterAt].FindChildrenWithClassTraverse(
'footer__vote-binding-label');
for (var VoteBindAt = 0; VoteBindAt < VoteFooterLabels.length; ++VoteBindAt) {
VoteSet(VoteFooterLabels[VoteBindAt], 'fontSize', VoteBox.footerSize);
VoteSet(VoteFooterLabels[VoteBindAt], 'fontWeight', 'medium');
VoteSet(VoteFooterLabels[VoteBindAt], 'letterSpacing', '0px');
}
}
};
var VoteDressBox = function (box, colour, art) {
if (!box)
return;
VoteSet(box, 'height', VoteBox.boxHeight);
VoteSet(box, 'backgroundColor', VoteBox.boxBg);
var kids = box.Children();
for (var kid = 0; kid < kids.length; ++kid) {
if (kids[kid].paneltype === 'Image')
K.PaintArt(kids[kid], art, {size: 'contain'});
else if (kids[kid].paneltype === 'Label') {
VoteSet(kids[kid], 'fontSize', VoteBox.countSize);
VoteSet(kids[kid], 'fontWeight', 'bold');
VoteSet(kids[kid], 'textAlign', 'center');
VoteSet(kids[kid], 'color', colour);
}
}
};
var VoteGeneration = (typeof VoteGeneration === 'undefined' ? 0 : VoteGeneration) + 1;
var VoteTick = function (generation) {
if (generation !== VoteGeneration)
return;
try {
var root = contextPanel.FindChildrenWithClassTraverse('hud-vote')[0];
if (root) {
if (!root.BHasClass('vote-dressed')) {
addC(root, 'vote-dressed');
VoteDress(root);
}
var wanted = root.BHasClass('hud-vote-type--auto-instant-surrender')
? '480px' : VoteBox.width;
if (root.LastWidth !== wanted) {
root.LastWidth = wanted;
VoteSet(root, 'width', wanted);
}
}
} catch (error) {
}
S.Schedule(0.25, function () {
VoteTick(generation);
});
};
S.Schedule(0.0, (function (generation) {
return function () {
VoteTick(generation);
};
})(VoteGeneration));

})(); } catch (e) { K.err.push("vote: " + e); }
return K.err.length ? K.err.join(" / ") : 1;
//#
var K = $.GetContextPanel().mvSf; if (!K || !K.live) return 0;
var S = K.S, contextPanel = K.C, sty = K.sty, addC = K.addC, remC = K.remC, setC = K.setC, move = K.move, before = K.before, find = K.find;
try { (function () {
var Ws = {
blockRaise: 68,
iconScale: 0.85,
iconNudge: 6,
iconDim: '#606060',
iconLit: '#ffffff',
plateOpacity: '0.58',
plateWidth: '216px',
plateRight: 0,
keySize: 18,
keyOpacity: '0.92',
nameSize: 18,
nameSpacing: '-0.4px',
nameTop: 1,
ownedColor: '#BFBFBF',
ownedOpacity: '0.95',
countSize: 16,
countBottom: 5,
keySource: 'bind',
keyChars: 1,
shadow: '0px 0px 0px #00000000',
kitWidth: 43,
kitHeight: 45,
kitRight: 16,
kitGap: 9,
line: 84,
};
var WsList = find('weapon-selection-list');
var WsAlways = find('id-weapon-selection-list__always-on-container');
var WsClassic = null;
for (var WsAt = WsAlways || WsList; WsAt; WsAt = WsAt.GetParent())
if (WsAt.BHasClass('weapon-selection-classic')) {
WsClassic = WsAt;
break;
}
var WsRarityLogged = false;
var WsOwnerLogged = false;
var WsOldDefuse = find('Defuse');
if (WsOldDefuse)
WsOldDefuse.DeleteAsync(0);
if (WsClassic) {
var WsDefuseIcon = S.CreatePanel('Image', WsClassic, 'Defuse');
WsDefuseIcon.hittest = false;
WsDefuseIcon.SetImage('s2r://panorama/images/icons/ui/defuser_white.vsvg');
sty(WsDefuseIcon).width = Ws.kitWidth + 'px';
sty(WsDefuseIcon).height = Ws.kitHeight + 'px';
sty(WsDefuseIcon).horizontalAlign = 'right';
sty(WsDefuseIcon).marginRight = Ws.kitRight + 'px';
sty(WsDefuseIcon).marginBottom = Ws.kitGap + 'px';
sty(WsDefuseIcon).washColor = '#ffffff';
sty(WsDefuseIcon).visibility = 'collapse';
var WsBottom = WsClassic.GetChild(0);
if (WsBottom && WsBottom !== WsDefuseIcon)
before(WsClassic, WsDefuseIcon, WsBottom);
}
var WsOnce = function (panel, marker, write) {
if (!panel || panel.BHasClass(marker))
return false;
addC(panel, marker);
write(panel);
return true;
};
var WsSlots = ['gear-slot--0', 'gear-slot--1', 'gear-slot--2', 'gear-slot--3', 'gear-slot--4'];
var WsRarityClasses = ['weapon-selection-item--rarity-0', 'weapon-selection-item--rarity-1',
'weapon-selection-item--rarity-2', 'weapon-selection-item--rarity-3',
'weapon-selection-item--rarity-4', 'weapon-selection-item--rarity-5',
'weapon-selection-item--rarity-6', 'weapon-selection-item--rarity-7',
'weapon-selection-item--rarity-99'];
var WsRarityColors = ['#ffffff', '#b0c3d9', '#5e98d9', '#4b69ff', '#8847ff', '#d32ce6', '#eb4b4b',
'#e4ae39', '#ffd700'];
var WsWhich = function (panel, names) {
for (var at = 0; at < names.length; ++at)
if (panel.BHasClass(names[at]))
return at;
return -1;
};
if (WsClassic)
sty(WsClassic).transform = 'translateY(-' + Ws.blockRaise + 'px)';
var WsPips = function () {
if (!WsAlways || !WsAlways.IsValid())
return;
for (var pip of WsAlways.FindChildrenWithClassTraverse('grenade-pip_container'))
WsOnce(pip, 'ws-pip', function (panel) {
sty(panel).visibility = 'collapse';
});
};
var WsGlow = function () {
if (!WsAlways || !WsAlways.IsValid())
return;
for (var glow of WsAlways.FindChildrenWithClassTraverse('hud-bottom-row-background--right--objective'))
WsOnce(glow, 'ws-glow-column', function (panel) {
sty(panel).x = '0px';
});
};
var WsDefuse = function () {
if (WsAlways && WsAlways.IsValid())
for (var row of WsAlways.FindChildrenWithClassTraverse('kit'))
WsOnce(row, 'ws-kit-hidden', function (panel) {
sty(panel).visibility = 'collapse';
});
var icon = find('Defuse');
if (!icon)
return;
var kit = false;
for (var at = icon; at && !kit; at = at.GetParent())
kit = at.BHasClass('HUD--has-kit');
if (icon.BHasClass('ws-haskit') !== kit) {
setC(icon, 'ws-haskit', kit);
sty(icon).visibility = kit ? 'visible' : 'collapse';
}
};
var WsBand = function () {
if (!WsAlways || !WsAlways.IsValid())
return;
var nades = 0;
var bombs = 0;
var bombRow = null;
for (var row of WsAlways.FindChildrenWithClassTraverse('weapon-row')) {
var items = row.FindChildrenWithClassTraverse('weapon-selection-item').length;
if (row.BHasClass('gear-slot--3'))
nades += items;
else if (row.BHasClass('gear-slot--4')) {
bombRow = row;
bombs += items;
}
}
var lines = (nades > 0 ? 1 : 0) + (bombs > 0 ? 1 : 0);
var drop = lines > 1 ? Ws.line : 0;
if (bombRow && bombRow.WsDrop !== drop) {
bombRow.WsDrop = drop;
sty(bombRow).transform = 'translateY(' + drop + 'px)';
}
if (WsAlways.WsLines !== lines) {
WsAlways.WsLines = lines;
sty(WsAlways).visibility = lines > 0 ? 'visible' : 'collapse';
sty(WsAlways).height = (Math.max(lines, 1) * Ws.line) + 'px';
}
};
var WsEmbeddedDone = false;
var WsEmbeddedTicks = 0;
var WsEmbedded = function () {
if (WsEmbeddedDone || (WsEmbeddedTicks++ % 10) !== 0)
return;
var panel = find('EmbeddedHudWeaponSelection');
if (!panel)
return;
sty(panel).visibility = 'collapse';
WsEmbeddedDone = true;
};
var WsFound = {};
var WsSkin = function (item) {
var label = item.FindChildrenWithClassTraverse('weapon-selection-item-name-text')[0];
var text = label ? String(label.text || '') : '', cut = text.indexOf(' | ');
if (cut < 0)
return -1;
var id = function (def, paint) { return InventoryAPI.GetFauxItemIDFromDefAndPaintIndex(def, paint); };
var called = function (def, paint) { return String(InventoryAPI.GetItemName(id(def, paint)) || ''); };
var f = WsFound[text];
if (!f) {
f = WsFound[text] = {def: 0, paint: 1, rarity: -1};
for (var def = 1, best = 0; def < 600; ++def) {
var weapon = called(def, 0);
if (weapon.length > best && text.slice(0, cut).indexOf(weapon) >= 0) {
f.def = def;
best = weapon.length;
}
}
}
for (var n = 0; f.def && f.rarity < 0 && f.paint < 2000 && n < 100; ++n, ++f.paint)
if (called(f.def, f.paint).split(' | ')[1] === text.slice(cut + 3))
f.rarity = WsRarityColors.indexOf(String(InventoryAPI.GetItemRarityColor(id(f.def, f.paint))).toLowerCase());
if (f.rarity >= 0)
addC(item, WsRarityClasses[f.rarity]);
return f.rarity;
};
var WsRow = function (row) {
var slot = WsWhich(row, WsSlots);
WsOnce(row, 'ws-row-inset', function (panel) {
sty(panel).marginRight = '0px';
for (var container of panel.FindChildrenWithClassTraverse('weapon-row-horiz-container'))
sty(container).marginRight = '6px';
});
for (var background of row.FindChildrenWithClassTraverse('weapon-row-background'))
WsOnce(background, 'ws-plate', function (panel) {
sty(panel).width = Ws.plateWidth;
sty(panel).horizontalAlign = 'right';
sty(panel).marginRight = Ws.plateRight + 'px';
K.PaintArt(panel, 'weaponplate', {size: '100% 100%', opacity: Ws.plateOpacity});
});
for (var number of row.FindChildrenWithClassTraverse('weapon-row-number')) {
WsOnce(number, 'ws-key-2', function (panel) {
sty(panel).fontSize = Ws.keySize + 'px';
sty(panel).fontWeight = 'bold';
sty(panel).opacity = Ws.keyOpacity;
sty(panel).textShadow = Ws.shadow;
sty(panel).whiteSpace = 'nowrap';
sty(panel).textOverflow = 'noclip';
sty(panel).overflow = 'noclip';
});
var current = String(number.text || '').trim();
var want = null;
if (Ws.keySource === 'slot')
want = slot >= 0 ? String(slot + 1) : null;
else if (Ws.keyChars > 0)
want = current.substring(0, Ws.keyChars);
}
var iconTransform = 'scale3d(' + Ws.iconScale + ',' + Ws.iconScale + ',1)'
+ (slot >= 3 ? ' translateY(' + Ws.iconNudge + 'px)' : '');
for (var item of row.FindChildrenWithClassTraverse('weapon-selection-item')) {
var selected = item.BHasClass('weapon-selection-item--selected');
var rarity = WsWhich(item, WsRarityClasses);
if (rarity < 0)
rarity = WsSkin(item);
if (selected && !WsRarityLogged) {
WsRarityLogged = true;
}
for (var icon of item.FindChildrenWithClassTraverse('weapon-selection-item-icon-main')) {
WsOnce(icon, 'ws-icon', function (panel) {
sty(panel).transform = iconTransform;
sty(panel).opacity = '1.0';
sty(panel).overflow = 'noclip';
if (slot >= 3)
try {
sty(panel).preTransformScale2d = '-1, 1';
} catch (error) {
}
});
var wash = selected ? Ws.iconLit : Ws.iconDim;
if (icon.WsWash !== wash) {
icon.WsWash = wash;
sty(icon).washColor = wash;
}
}
for (var box of item.FindChildrenWithClassTraverse('weapon-selection-item-icon'))
WsOnce(box, 'ws-iconbox', function (panel) {
sty(panel).overflow = 'noclip';
});
var nameColor = selected && rarity >= 0 ? WsRarityColors[rarity] : '#ffffff';
var plainName = '';
for (var name of item.FindChildrenWithClassTraverse('weapon-selection-item-name-text')) {
plainName = String(name.text || '');
WsOnce(name, 'ws-name-2', function (panel) {
sty(panel).fontFamily = 'Stratum2';
sty(panel).fontWeight = 'bold';
sty(panel).fontSize = Ws.nameSize + 'px';
sty(panel).letterSpacing = Ws.nameSpacing;
sty(panel).marginTop = Ws.nameTop + 'px';
sty(panel).textOverflow = 'noclip';
sty(panel).textShadow = Ws.shadow;
});
if (name.WsColor !== nameColor) {
name.WsColor = nameColor;
sty(name).color = nameColor;
}
}
for (var owned of item.FindChildrenWithClassTraverse('weapon-selection-item-name-text-owned')) {
WsOnce(owned, 'ws-owned-2', function (panel) {
sty(panel).fontFamily = 'Stratum2';
sty(panel).fontWeight = 'bold';
sty(panel).fontSize = Ws.nameSize + 'px';
sty(panel).letterSpacing = Ws.nameSpacing;
sty(panel).marginTop = Ws.nameTop + 'px';
sty(panel).textOverflow = 'noclip';
sty(panel).textShadow = Ws.shadow;
sty(panel).color = Ws.ownedColor;
sty(panel).opacity = Ws.ownedOpacity;
});
}
for (var count of item.FindChildrenWithClassTraverse('weapon-selection-item-count'))
WsOnce(count, 'ws-count-2', function (panel) {
sty(panel).fontSize = Ws.countSize + 'px';
sty(panel).marginBottom = Ws.countBottom + 'px';
sty(panel).textShadow = Ws.shadow;
});
}
};
var WsGeneration = (typeof WsGeneration === 'undefined' ? 0 : WsGeneration) + 1;
var WsTick = function (generation) {
if (generation !== WsGeneration)
return;
try {
WsPips();
WsBand();
WsEmbedded();
WsGlow();
WsDefuse();
for (var container of [WsAlways, WsList]) {
if (!container || !container.IsValid())
continue;
for (var row of container.FindChildrenWithClassTraverse('weapon-row'))
WsRow(row);
}
} catch (error) {
}
S.Schedule(0.1, function () {
WsTick(generation);
});
};
S.Schedule(0.0, (function (generation) {
return function () {
WsTick(generation);
};
})(WsGeneration));

})(); } catch (e) { K.err.push("weapon_select: " + e); }
try { (function () {
var WaOwner = find('jsHudHealthArmorAmmoMore');
if (!WaOwner) {
for (var WaAt = find('hud-WPN-main'); WaAt; WaAt = WaAt.GetParent()) {
if (WaAt.GetParent() === contextPanel) {
WaOwner = WaAt;
break;
}
}
}
var Wa = {
plateWidth: 340,
plateHeight: 59,
rightGap: 0,
bottomGap: 0,
clipRight: 160,
clipWidth: 72,
clipY: 0,
clipSize: 44,
reserveRight: 110,
reserveY: 2,
reserveSize: 24,
slashOpacity: '0.4',
slashGap: 4,
magWidth: 20,
magGap: 4,
magY: 1,
get color() { return K.g.HudTextColor || '#ffffff'; },
shadow: '0px 0px 3px 0.0 #000000DD',
lowShadow: '0px 0px 9px 2.5 #DD0000',
letterSpacing: 0,
};
var WaMags = ['magazine', 'banana_mag', 'shotgun_shell', 'box', 'revolver_loader', 'bizon_tube', 'p90'];
var WaMagClasses = WaMags.map(function (type) {
return 'HUD--ammo-reserve--' + type;
});
var WaMagSrc = function (type) {
return 's2r://panorama/images/hud/ammo_reserve_' + type + '.vsvg';
};
var WaAncestor = function (panel, names) {
for (var at = panel; at; at = at.GetParent())
for (var n = 0; n < names.length; ++n)
if (at.BHasClass(names[n]))
return names[n];
return null;
};
var WaMain = WaOwner ? WaOwner.FindChildTraverse('hud-WPN-main') : null;
var WaSrcClip = null;
var WaSrcReserve = null;
if (WaMain) {
sty(WaMain).opacity = '0.0';
var WaClipGroup = WaMain.FindChildrenWithClassTraverse('hud-WPN-text')[0];
if (WaClipGroup)
WaSrcClip = WaClipGroup.FindChildrenWithClassTraverse('hud-HA-health_or_ammo-label')[0];
WaSrcReserve = WaMain.FindChildTraverse('HudReserveAmmoCounter');
}
var WaOldRoot = find('Ammo');
if (WaOldRoot)
WaOldRoot.DeleteAsync(0);
if (WaMain) {
var WaRoot = S.CreatePanel('Panel', contextPanel, 'Ammo');
WaRoot.hittest = false;
sty(WaRoot).width = Wa.plateWidth + 'px';
sty(WaRoot).height = Wa.plateHeight + 'px';
sty(WaRoot).horizontalAlign = 'right';
sty(WaRoot).verticalAlign = 'bottom';
sty(WaRoot).marginRight = Wa.rightGap + 'px';
sty(WaRoot).marginBottom = Wa.bottomGap + 'px';
sty(WaRoot).zIndex = '20';
sty(WaRoot).visibility = 'collapse';
K.PaintArt(WaRoot, 'ammoplate');
var WaClip = S.CreatePanel('Label', WaRoot, 'AmmoClip');
WaClip.hittest = false;
sty(WaClip).width = Wa.clipWidth + 'px';
sty(WaClip).horizontalAlign = 'right';
sty(WaClip).verticalAlign = 'center';
sty(WaClip).marginRight = Wa.clipRight + 'px';
sty(WaClip).y = Wa.clipY + 'px';
sty(WaClip).fontFamily = 'Stratum2';
sty(WaClip).fontWeight = 'bold';
sty(WaClip).fontSize = Wa.clipSize + 'px';
sty(WaClip).lineHeight = Wa.clipSize + 'px';
sty(WaClip).color = Wa.color;
sty(WaClip).letterSpacing = Wa.letterSpacing + 'px';
sty(WaClip).textShadow = Wa.shadow;
sty(WaClip).textAlign = 'right';
sty(WaClip).textOverflow = 'shrink';
var WaReserve = S.CreatePanel('Panel', WaRoot, 'AmmoReserve');
WaReserve.hittest = false;
sty(WaReserve).flowChildren = 'right';
sty(WaReserve).width = 'fit-children';
sty(WaReserve).height = 'fit-children';
sty(WaReserve).horizontalAlign = 'right';
sty(WaReserve).verticalAlign = 'center';
sty(WaReserve).marginRight = (Wa.reserveRight - Wa.magWidth - Wa.magGap) + 'px';
sty(WaReserve).y = Wa.reserveY + 'px';
var WaSlash = S.CreatePanel('Label', WaReserve, 'AmmoSlash');
WaSlash.hittest = false;
sty(WaSlash).verticalAlign = 'center';
sty(WaSlash).fontFamily = 'Stratum2';
sty(WaSlash).fontWeight = 'bold';
sty(WaSlash).fontSize = Wa.reserveSize + 'px';
sty(WaSlash).lineHeight = Wa.reserveSize + 'px';
sty(WaSlash).color = Wa.color;
sty(WaSlash).opacity = Wa.slashOpacity;
sty(WaSlash).textShadow = Wa.shadow;
sty(WaSlash).marginRight = Wa.slashGap + 'px';
WaSlash.text = '/';
var WaCount = S.CreatePanel('Label', WaReserve, 'AmmoCount');
WaCount.hittest = false;
sty(WaCount).verticalAlign = 'center';
sty(WaCount).fontFamily = 'Stratum2';
sty(WaCount).fontWeight = 'bold';
sty(WaCount).fontSize = Wa.reserveSize + 'px';
sty(WaCount).lineHeight = Wa.reserveSize + 'px';
sty(WaCount).color = Wa.color;
sty(WaCount).letterSpacing = Wa.letterSpacing + 'px';
sty(WaCount).textShadow = Wa.shadow;
sty(WaCount).textAlign = 'right';
sty(WaCount).marginRight = Wa.magGap + 'px';
var WaMag = S.CreatePanel('Image', WaReserve, 'AmmoMag');
WaMag.hittest = false;
WaMag.SetImage(WaMagSrc('magazine'));
sty(WaMag).width = Wa.magWidth + 'px';
sty(WaMag).height = Wa.magWidth + 'px';
sty(WaMag).verticalAlign = 'center';
sty(WaMag).y = Wa.magY + 'px';
sty(WaMag).washColor = Wa.color;
}
var WaGeneration = (typeof WaGeneration === 'undefined' ? 0 : WaGeneration) + 1;
var WaRead = function (label) {
if (!label)
return null;
try {
var value = parseInt(label.text, 10);
return isFinite(value) ? value : null;
} catch (error) {
return null;
}
};
var WaTick = function (generation) {
if (generation !== WaGeneration)
return;
try {
var owner = find('jsHudHealthArmorAmmoMore');
var root = find('Ammo');
var main = find('hud-WPN-main');
if (owner && root && main) {
var active = owner.BHasClass('HUD--HA--active');
if (root.BHasClass('ammo-active') !== active) {
setC(root, 'ammo-active', active);
sty(root).visibility = active ? 'visible' : 'collapse';
}
var clipLabel = find('AmmoClip');
var reserveRow = find('AmmoReserve');
var countLabel = find('AmmoCount');
var magIcon = find('AmmoMag');
var holding = !!WaAncestor(main, ['HUD--holding-0ammo', 'HUD--holding-1ammo']);
if (clipLabel && reserveRow && clipLabel.BHasClass('ammo-empty') !== holding) {
setC(clipLabel, 'ammo-empty', holding);
sty(clipLabel).visibility = holding ? 'collapse' : 'visible';
sty(reserveRow).visibility = holding ? 'collapse' : 'visible';
sty(root.MvArt).visibility = holding ? 'collapse' : 'visible';
}
if (!holding) {
var clip = WaRead(WaSrcClip);
if (clipLabel && clip !== null && clipLabel.Value !== clip) {
clipLabel.Value = clip;
clipLabel.text = String(clip);
var low = !!WaAncestor(main, ['HUD--ammo-clip--low']);
if (clipLabel.Low !== low) {
clipLabel.Low = low;
sty(clipLabel).textShadow = low ? Wa.lowShadow : Wa.shadow;
}
}
var reserve = WaRead(WaSrcReserve);
if (countLabel && reserve !== null && countLabel.Value !== reserve) {
countLabel.Value = reserve;
countLabel.text = String(reserve);
}
if (magIcon) {
var found = WaAncestor(main, WaMagClasses);
var type = found ? found.substring('HUD--ammo-reserve--'.length) : 'magazine';
if (magIcon.Mag !== type) {
magIcon.Mag = type;
magIcon.SetImage(WaMagSrc(type));
}
}
}
}
} catch (error) {
}
S.Schedule(0.1, function () {
WaTick(generation);
});
};
S.Schedule(0.0, (function (generation) {
return function () {
WaTick(generation);
};
})(WaGeneration));

})(); } catch (e) { K.err.push("weaponammo: " + e); }
return K.err.length ? K.err.join(" / ") : 1;
//#
var K = $.GetContextPanel().mvSf; if (!K || !K.live) return 0;
var S = K.S, contextPanel = K.C, sty = K.sty, addC = K.addC, remC = K.remC, setC = K.setC, move = K.move, before = K.before, find = K.find;
try { (function () {
var Win = {
y: 112,
width: 818,
height: 126,
titleSize: 38,
titleTop: 6,
titleColor: '#C1C1C1B8',
mvpLeft: 21,
mvpBottom: 6,
mvpHeight: 66,
avatar: 60,
avatarBorder: '#858585',
star: 16,
starColor: '#ffd856',
nameSize: 20,
nameColor: '#999999ff',
nameTop: 55,
kitTop: 80,
kitIcon: 40,
kitHeight: 40,
kitSize: 15,
kitColor: '#bcbcbc9A',
funfactSize: 19,
funfactColor: '#FFFFFFC1',
funfactBg: '#000000AE',
funfactHeight: 41,
factDrop: 120,
flash: 0.4,
flashIn: 0.4,
fact: 0.16,
hide: 0.2,
};
var WinDrawBg = 'gradient( linear, 100% 0%, 0% 0%, from( #00000000 ), color-stop( 0.20, #00000099 ),'
+ ' color-stop( 0.50, #000000e6 ), color-stop( 0.80, #00000099 ), to( #00000000 ) )';
var WinNoShadow = '0px 0px 0px #00000000';
var WinMvpXuid = (typeof WinMvpXuid === 'undefined' ? '' : WinMvpXuid);
var WinMvpEvents = (typeof WinMvpEvents === 'undefined' ? false : WinMvpEvents);
if (!WinMvpEvents) {
try {
S.RegisterForUnhandledEvent('HudWinPanel_MVP', function (xuid) {
WinMvpXuid = String(xuid || '');
});
WinMvpEvents = true;
} catch (error) {
}
}
var WinFirst = function (root, cls) {
if (!root)
return null;
var found = root.FindChildrenWithClassTraverse(cls);
return found.length ? found[0] : null;
};
var WinOnce = function (panel, marker) {
if (!panel || panel.BHasClass(marker))
return false;
addC(panel, marker);
return true;
};
var WinStyleOnce = function (panel, marker) {
if (!panel)
return false;
var stamps = panel.WinStyleStamps || (panel.WinStyleStamps = {});
if (stamps[marker] === WinGeneration)
return false;
stamps[marker] = WinGeneration;
return true;
};
var WinHasClass = function (from, name) {
for (var at = from; at; at = at.GetParent()) {
try {
if (at.BHasClass(name))
return true;
} catch (error) {
}
if (at === contextPanel)
break;
}
try {
var found = from && from.FindChildrenWithClassTraverse(name);
if (found && found.length)
return true;
} catch (error) {
}
return false;
};
var WinCollapse = function (panel) {
if (WinOnce(panel, 'win-hidden'))
sty(panel).visibility = 'collapse';
};
var WinTeam = function (root) {
for (var at = root; at && at !== contextPanel; at = at.GetParent()) {
var ct = at.BHasClass('WinPanelRoot--Win--CT');
var t = at.BHasClass('WinPanelRoot--Win--T');
if (ct !== t)
return ct ? 'ct' : 't';
}
return 'draw';
};
var WinPaintTeam = function (result, team) {
for (var side of ['ct', 't']) {
var id = 'SfWinPlate_' + side;
var image = result.FindChildTraverse(id);
if (!image) {
image = S.CreatePanel('Image', result, id);
image.hittest = false;
image.SetImage(K.ArtUrl(side === 'ct' ? 'winpanelct' : 'winpanelt'));
sty(image).width = '100%';
sty(image).height = '100%';
var first = result.GetChild(0);
if (first && first !== image)
before(result, image, first);
}
sty(image).visibility = team === side ? 'visible' : 'collapse';
}
sty(result).backgroundImage = 'none';
sty(result).backgroundColor = team === 'draw' ? WinDrawBg : '#00000000';
};
var WinTitle = function (result) {
var t = result.FindChildTraverse('SfWinTitle') || S.CreatePanel('Label', result, 'SfWinTitle');
WinCollapse(WinFirst(result, 'WinPanel__Result__Title'));
return t;
};
var WinTitleCache = (typeof WinTitleCache === 'undefined' ? {} : WinTitleCache);
var WinLocalize = function (token) {
var text = S.Localize(token);
return (text && text.length > 1 && text.charAt(0) !== '#') ? text : null;
};
var WinTitleText = function (team) {
if (team === 'draw')
return null;
if (WinTitleCache[team])
return WinTitleCache[team];
var whole = team === 'ct'
? (WinLocalize('#SFUI_Winpanel_ct_win') || WinLocalize('#SFUI_WinPanel_ct_win'))
: (WinLocalize('#SFUI_Winpanel_t_win') || WinLocalize('#SFUI_WinPanel_t_win'));
if (!whole) {
var side = WinLocalize(team === 'ct' ? '#counter-terrorists' : '#terrorists')
|| (team === 'ct' ? 'Counter-Terrorists' : 'Terrorists');
whole = side + ' Win';
}
WinTitleCache[team] = whole;
return whole;
};
var WinText = function (panel) {
if (!panel)
return '';
var text = '';
try {
text = String(panel.text || panel.Text || '');
if (!text || text.charAt(0) === '#' || text.charAt(0) === '{')
text = String(panel.GetAttributeString('text', '') || '');
} catch (error) {
return '';
}
if (text.charAt(0) === '#' || text.charAt(0) === '{')
return '';
return text;
};
var WinMvpText = function (name, reason) {
if (!name)
return reason || '';
var plainName = name.replace(/<[^>]*>/g, '');
var plainReason = reason.replace(/<[^>]*>/g, '');
if (plainReason.indexOf('MVP: ' + plainName) === 0)
return reason;
var m = /^\s*(\S{1,8}\s*:)\s*([^]*)$/.exec(reason);
return (m ? m[1] : 'MVP:') + ' ' + name + ' ' + (m ? m[2] : reason);
};
var WinMvpApiName = function (root) {
try {
if (typeof GameStateAPI === 'undefined' || typeof GameStateAPI.GetPlayerName !== 'function')
return '';
var avatar = root && root.FindChildTraverse('MVPAvatar');
var xuid = avatar ? String(avatar.steamid || avatar.xuid || '') : '';
if (avatar && (!xuid || xuid.charAt(0) === '{'))
xuid = String(avatar.GetAttributeString('steamid', '') || avatar.GetAttributeString('xuid', '') || '');
var candidates = [];
if (WinMvpXuid)
candidates.push(WinMvpXuid);
if (xuid && xuid.charAt(0) !== '{' && xuid !== '0')
candidates.push(xuid);
for (var at = 0; at < candidates.length; ++at) {
var candidate = candidates[at];
if (!candidate || candidate.charAt(0) === '{' || candidate === '0')
continue;
var name = String(GameStateAPI.GetPlayerName(candidate) || '');
if (name && name.charAt(0) !== '#' && name.charAt(0) !== '{')
return name;
}
return '';
} catch (error) {
return '';
}
};
var WinDressPlate = function (root, result) {
if (!WinStyleOnce(result, 'win-plate-3'))
return;
sty(result).width = Win.width + 'px';
sty(result).height = Win.height + 'px';
sty(result).border = '0px solid #00000000';
sty(result).borderRadius = '0px';
sty(result).flowChildren = 'none';
try {
sty(result).worldBlur = 'none';
} catch (error) {
}
var section = WinFirst(root, 'WinPanelTopSection');
if (section) {
sty(section).width = Win.width + 'px';
sty(section).marginBottom = '0px';
sty(section).horizontalAlign = 'center';
sty(section).overflow = 'noclip';
}
var contents = WinFirst(root, 'WinPanelTopSection__Contents');
if (contents) {
sty(contents).width = Win.width + 'px';
sty(contents).overflow = 'noclip';
}
var container = WinFirst(root, 'WinPanelBasicContainer');
if (container)
sty(container).overflow = 'noclip';
var white = WinFirst(result, 'WinPanel__Result__white');
if (white) {
remC(white, 'win-hidden');
sty(white).visibility = 'visible';
sty(white).width = '100%';
sty(white).height = '100%';
sty(white).zIndex = '50';
sty(white).backgroundColor = '#ffffff';
sty(white).transitionProperty = 'opacity';
sty(white).transitionDuration = '0.06s';
sty(white).transitionDelay = '0s';
sty(white).opacity = '0.0';
var first = result.GetChild(0);
if (first && first !== white)
before(result, white, first);
}
};
var WinDressTitle = function (title) {
if (!title)
return;
addC(title, 'win-title');
if (!WinStyleOnce(title, 'win-title-2'))
return;
remC(title, 'WinPanel__Result__Title');
sty(title).fontFamily = 'Stratum2';
sty(title).fontSize = Win.titleSize + 'px';
sty(title).fontWeight = 'bold';
sty(title).color = Win.titleColor;
sty(title).washColor = '#FFFFFF';
sty(title).textShadow = WinNoShadow;
sty(title).width = '100%';
sty(title).height = (Win.titleSize + 10) + 'px';
sty(title).verticalAlign = 'top';
sty(title).horizontalAlign = 'center';
sty(title).textAlign = 'center';
sty(title).marginTop = Win.titleTop + 'px';
sty(title).marginBottom = '0px';
};
var WinPulse = function (plate, white, up) {
try {
if (!plate.BHasClass('win-shown'))
return;
sty(plate).brightness = up ? '2.0' : '1.0';
if (white) {
sty(white).transitionDuration = '0.04s';
sty(white).opacity = up ? '0.4' : '0.0';
}
} catch (error) {
}
};
var WinFadePlate = function (plate, white, shown) {
if (!plate)
return;
if (WinOnce(plate, 'win-fade-1')) {
sty(plate).transform = 'none';
sty(plate).transitionProperty = 'opacity, brightness';
sty(plate).transitionDuration = (Win.flashIn * 0.4) + 's, 0.06s';
sty(plate).transitionTimingFunction = 'linear';
sty(plate).transitionDelay = '0s';
sty(plate).opacity = '0.0';
sty(plate).brightness = '1.0';
remC(plate, 'win-shown');
}
if (plate.BHasClass('win-shown') === shown)
return;
setC(plate, 'win-shown', shown);
sty(plate).transitionDuration = (shown ? Win.flashIn * 0.4 : Win.hide) + 's, 0.06s';
sty(plate).opacity = shown ? '1.0' : '0.0';
if (!shown) {
sty(plate).brightness = '1.0';
if (white)
sty(white).opacity = '0.0';
return;
}
S.Schedule(Win.flash * 0.6, function () {
WinPulse(plate, white, true);
});
S.Schedule(Win.flash * 0.75, function () {
WinPulse(plate, white, false);
});
};
var WinSlideRow = function (panel, shown, ready) {
if (!panel)
return;
sty(panel).animationName = 'none';
var stockText = panel.FindChildTraverse('FunFactText');
if (stockText)
sty(stockText).animationName = 'none';
if (WinStyleOnce(panel, 'win-slide-5')) {
sty(panel).transitionProperty = 'opacity, transform';
sty(panel).transitionDuration = '0.08s, ' + Win.fact + 's';
sty(panel).transitionTimingFunction = 'linear, ease-out';
sty(panel).transitionDelay = '0s';
}
if (!ready || !shown) {
remC(panel, 'win-shown');
sty(panel).opacity = '0.0';
sty(panel).transform = 'translateY(' + Win.factDrop + 'px)';
sty(panel).visibility = 'collapse';
return;
}
sty(panel).visibility = 'visible';
sty(panel).transitionDelay = '0s';
if (stockText) {
sty(stockText).transitionDuration = '0s';
sty(stockText).transitionDelay = '0s';
}
if (panel.BHasClass('win-shown') === shown)
return;
setC(panel, 'win-shown', shown);
sty(panel).transform = shown ? 'translateY(0px)' : 'translateY(' + Win.factDrop + 'px)';
sty(panel).opacity = shown ? '1.0' : '0.0';
};
var WinFactText = function (root, result) {
for (var scope of [result, root]) {
try {
var text = String(S.Localize('{s:winpanel-funfact}', scope) || '');
if (text && text.charAt(0) !== '{' && text.charAt(0) !== '#')
return text;
} catch (error) {
}
}
return '';
};
var WinApplyFunfact = function (root, result, visible) {
var fact = root.FindChildTraverse('Funfact');
if (!fact)
return;
var display = fact.FindChildTraverse('SfWinFactText');
if (!display)
return;
var value = WinFactText(root, result);
var state = fact.WinFactState;
if (!state)
state = fact.WinFactState = {previous: value, visible: false, ready: false, last: ''};
if (!visible) {
if (state.visible) {
state.previous = state.last || value;
state.ready = false;
}
} else if (value && (value !== state.previous
|| WinHasClass(root, 'winpanel-funfacts--show'))) {
state.ready = true;
}
state.visible = visible;
var shown = visible && state.ready && !!value;
var text = shown ? value : '';
if (shown)
state.last = value;
if (display.text !== text)
display.text = text;
WinSlideRow(fact, shown, !!text);
};
var WinDressFunfact = function (root) {
var funfact = root.FindChildTraverse('Funfact');
var contents = WinFirst(root, 'WinPanelTopSection__Contents');
if (!funfact || !contents || !WinStyleOnce(funfact, 'win-funfact-2'))
return;
if (funfact.GetParent() !== contents) {
move(funfact, contents);
var surrender = root.FindChildTraverse('Surrender');
if (surrender)
before(contents, funfact, surrender);
}
for (var at = funfact.GetParent(); at; at = at.GetParent()) {
try { sty(at).overflow = 'noclip noclip'; } catch (clipErr) {}
if (at === root)
break;
}
sty(funfact).width = '99.75%';
sty(funfact).horizontalAlign = 'center';
sty(funfact).backgroundColor = Win.funfactBg;
sty(funfact).marginTop = '2px';
sty(funfact).marginLeft = '2px';
sty(funfact).marginRight = '2px';
sty(funfact).padding = '6px 6px 8px 6px';
sty(funfact).height = (Win.funfactSize + 20) + 'px';
var source = funfact.FindChildTraverse('FunFactText');
if (source)
sty(source).visibility = 'collapse';
var text = funfact.FindChildTraverse('SfWinFactText')
|| S.CreatePanel('Label', funfact, 'SfWinFactText');
if (text) {
text.hittest = false;
text.html = true;
sty(text).fontFamily = 'Stratum2';
sty(text).fontSize = Win.funfactSize + 'px';
sty(text).fontWeight = 'medium';
sty(text).color = Win.funfactColor;
sty(text).letterSpacing = '0px';
sty(text).textAlign = 'center';
sty(text).width = '100%';
sty(text).height = (Win.funfactSize + 5) + 'px';
sty(text).margin = '0px';
sty(text).textShadow = WinNoShadow;
sty(text).opacity = '1.0';
sty(text).animationName = 'none';
sty(text).transitionDuration = '0s';
sty(text).transitionDelay = '0s';
}
};
var WinDressMvp = function (root, result) {
var mvp = root.FindChildTraverse('MVP');
if (mvp && WinStyleOnce(mvp, 'win-mvp-2')) {
if (mvp.GetParent() !== result)
move(mvp, result);
sty(mvp).verticalAlign = 'bottom';
sty(mvp).horizontalAlign = 'left';
sty(mvp).marginLeft = Win.mvpLeft + 'px';
sty(mvp).marginBottom = Win.mvpBottom + 'px';
sty(mvp).width = '696px';
sty(mvp).height = Win.mvpHeight + 'px';
sty(mvp).opacity = '1.0';
sty(mvp).overflow = 'noclip';
sty(mvp).transitionDuration = '0.0s';
}
if (mvp && mvp.GetParent() === result)
WinCollapse(WinFirst(root, 'MVP_section'));
var row = WinFirst(root, 'MVP__Winner');
if (row && WinStyleOnce(row, 'win-mvp-row')) {
sty(row).width = '100%';
sty(row).height = Win.mvpHeight + 'px';
sty(row).flowChildren = 'right';
sty(row).horizontalAlign = 'left';
sty(row).verticalAlign = 'bottom';
var icons = WinFirst(root, 'MVP__Winner_Icons');
if (icons) {
sty(icons).width = '68px';
sty(icons).height = Win.mvpHeight + 'px';
sty(icons).verticalAlign = 'bottom';
sty(icons).overflow = 'noclip';
}
}
var avatar = root.FindChildTraverse('MVPAvatar');
if (avatar && WinStyleOnce(avatar, 'win-avatar')) {
sty(avatar).width = Win.avatar + 'px';
sty(avatar).height = Win.avatar + 'px';
sty(avatar).verticalAlign = 'bottom';
sty(avatar).marginBottom = '3px';
sty(avatar).marginRight = '8px';
sty(avatar).border = '2px solid ' + Win.avatarBorder;
sty(avatar).borderRadius = '0px';
sty(avatar).backgroundColor = Win.avatarBorder;
sty(avatar).boxShadow = 'none';
var img = WinFirst(avatar, 'AvatarImage');
if (img) {
sty(img).padding = '0px';
sty(img).border = '0px solid #00000000';
sty(img).boxShadow = 'none';
}
}
WinCollapse(root.FindChildTraverse('jsHonorIcon'));
};
var WinMakeMvpLine = function (result) {
if (!result)
return null;
var line = result.FindChildTraverse('SfWinMvpLine');
var row = result.FindChildTraverse('SfWinMvpRow')
|| S.CreatePanel('Panel', result, 'SfWinMvpRow');
var restyle = WinStyleOnce(row, 'mvp-line');
if (line && !restyle)
return line;
row.hittest = false;
sty(row).width = '690px';
sty(row).height = '28px';
sty(row).x = '88px';
sty(row).y = Win.nameTop + 'px';
sty(row).flowChildren = 'right';
sty(row).overflow = 'noclip';
sty(row).zIndex = '40';
var star = row.FindChildTraverse('SfWinMvpStar')
|| S.CreatePanel('Image', row, 'SfWinMvpStar');
star.hittest = false;
star.SetImage(K.ArtUrl('winstar'));
sty(star).width = Win.star + 'px';
sty(star).height = Win.star + 'px';
sty(star).verticalAlign = 'center';
sty(star).margin = '0px 5px 2px 0px';
line = line || S.CreatePanel('Label', row, 'SfWinMvpLine');
line.hittest = false;
line.html = true;
sty(line).width = '640px';
sty(line).height = '28px';
sty(line).fontFamily = 'Stratum2';
sty(line).fontSize = Win.nameSize + 'px';
sty(line).fontWeight = 'medium';
sty(line).color = Win.nameColor;
sty(line).washColor = '#ffffffff';
sty(line).letterSpacing = '0px';
sty(line).textShadow = WinNoShadow;
sty(line).whiteSpace = 'nowrap';
sty(line).textOverflow = 'ellipsis';
sty(line).verticalAlign = 'center';
return line;
};
var WinDressText = function (root, result) {
var name = WinFirst(root, 'MVP__WinnerName');
var reason = WinFirst(root, 'MVP__Reason');
var line = WinMakeMvpLine(result);
if (line) {
var rawReason = WinText(reason);
var rawName = WinText(name) || WinMvpApiName(root);
var want = WinMvpText(rawName, rawReason);
if (line.text !== want)
line.text = want;
var ready = want.length > 0;
if (root.BHasClass('win-mvp-line') !== ready) {
setC(root, 'win-mvp-line', ready);
}
for (var cls of ['MVP__WinnerName', 'MVP__Reason']) {
for (var source of root.FindChildrenWithClassTraverse(cls)) {
sty(source).visibility = ready ? 'collapse' : 'visible';
}
}
for (var oldId of ['SfWp18NameRow', 'MvpStar']) {
var oldRow = root.FindChildTraverse(oldId);
if (oldRow)
sty(oldRow).visibility = ready ? 'collapse' : 'visible';
}
}
var kitBlock = root.FindChildTraverse('MVPMusicKit');
if (kitBlock && result && WinStyleOnce(kitBlock, 'win-kit-row-2')) {
if (kitBlock.GetParent() !== result)
move(kitBlock, result);
sty(kitBlock).flowChildren = 'right';
sty(kitBlock).width = '620px';
sty(kitBlock).height = Win.kitHeight + 'px';
sty(kitBlock).horizontalAlign = 'left';
sty(kitBlock).verticalAlign = 'top';
sty(kitBlock).x = '88px';
sty(kitBlock).y = Win.kitTop + 'px';
sty(kitBlock).margin = '0px';
sty(kitBlock).padding = '0px';
sty(kitBlock).opacity = '1.0';
sty(kitBlock).transform = 'none';
sty(kitBlock).transitionDuration = '0s';
sty(kitBlock).transitionDelay = '0s';
sty(kitBlock).overflow = 'noclip';
sty(kitBlock).zIndex = '40';
}
var kitIcon = root.FindChildTraverse('MVPMusicKitIcon');
if (kitIcon && kitBlock && WinStyleOnce(kitIcon, 'win-kit-icon-2')) {
if (kitIcon.GetParent() !== kitBlock) {
move(kitIcon, kitBlock);
var kitName = root.FindChildTraverse('MVPMusicKitName');
if (kitName)
before(kitBlock, kitIcon, kitName);
}
sty(kitIcon).width = Win.kitIcon + 'px';
sty(kitIcon).height = Win.kitIcon + 'px';
sty(kitIcon).transform = 'none';
sty(kitIcon).verticalAlign = 'bottom';
sty(kitIcon).marginRight = '4px';
sty(kitIcon).visibility = 'visible';
sty(kitIcon).opacity = '1.0';
}
for (var kit of root.FindChildrenWithClassTraverse('MVP__MusicKitText')) {
if (!WinStyleOnce(kit, 'win-kit-2'))
continue;
sty(kit).fontFamily = 'Stratum2';
sty(kit).fontSize = Win.kitSize + 'px';
sty(kit).fontWeight = 'light';
sty(kit).color = Win.kitColor;
sty(kit).washColor = '#ffffff';
sty(kit).opacity = '1.0';
sty(kit).brightness = '1.0';
sty(kit).textShadow = WinNoShadow;
sty(kit).width = 'fit-children';
sty(kit).maxWidth = '400px';
sty(kit).height = '24px';
sty(kit).verticalAlign = 'bottom';
sty(kit).marginBottom = '2px';
sty(kit).marginRight = '6px';
sty(kit).paddingLeft = '4px';
}
var surrender = root.FindChildTraverse('Surrender');
if (surrender && WinStyleOnce(surrender, 'win-surrender')) {
sty(surrender).width = '100%';
sty(surrender).fontSize = '16px';
sty(surrender).color = 'white';
sty(surrender).textAlign = 'center';
}
};
var WinStep = function (what, step) {
try {
step();
} catch (error) {
}
};
var WinApply = function () {
var root = find('HudWinPanel');
if (!root)
return;
var result = WinFirst(root, 'WinPanel__Result');
if (!result)
return;
if (WinStyleOnce(root, 'win-root')) {
sty(root).y = Win.y + 'px';
sty(root).horizontalAlign = 'center';
sty(root).overflow = 'noclip';
}
WinStep('plate', function () {
WinDressPlate(root, result);
});
WinStep('title', function () {
WinDressTitle(WinTitle(result));
});
WinStep('funfact', function () {
WinDressFunfact(root);
});
WinStep('mvp', function () {
WinDressMvp(root, result);
});
WinStep('text', function () {
WinDressText(root, result);
});
for (var cls of ['WinPanel__Result__double-arrows', 'WinPanel__Result__glitch', 'MVP__white']) {
for (var decor of root.FindChildrenWithClassTraverse(cls))
WinCollapse(decor);
}
WinCollapse(root.FindChildTraverse('id-match-mvp-map-container'));
var team = WinTeam(root);
WinPaintTeam(result, team);
var mvp = root.FindChildTraverse('MVP');
if (mvp) {
var visible = WinHasClass(root, 'winpanel-basic-round-result-visible');
var nativeMvpState = WinHasClass(root, 'winpanel-mvp--show');
var mvpName = WinText(WinFirst(root, 'MVP__WinnerName'));
var mvpReason = WinText(WinFirst(root, 'MVP__Reason'));
var showMvp = visible && root.BHasClass('win-mvp-line');
{
setC(mvp, 'win-mvp-shown', showMvp);
sty(mvp).visibility = showMvp ? 'visible' : 'collapse';
}
var mvpRow = result.FindChildTraverse('SfWinMvpRow');
if (mvpRow)
sty(mvpRow).visibility = showMvp && root.BHasClass('win-mvp-line') ? 'visible' : 'collapse';
}
var kitBlock = root.FindChildTraverse('MVPMusicKit');
if (kitBlock) {
var showKit = WinHasClass(root, 'winpanel-basic-round-result-visible')
&& WinHasClass(root, 'MVP__MusicKit--show');
setC(kitBlock, 'win-kit-shown', showKit);
sty(kitBlock).visibility = showKit ? 'visible' : 'collapse';
}
var visible = WinHasClass(root, 'winpanel-basic-round-result-visible');
var title = WinTitle(result);
if (title) {
var want = WinTitleText(team) || WinText(WinFirst(result, 'WinPanel__Result__Title'));
if (want && title.text !== want)
title.text = want;
}
WinFadePlate(result, WinFirst(result, 'WinPanel__Result__white'), visible);
WinApplyFunfact(root, result, visible);
if (root.BHasClass('win-visible') !== visible) {
setC(root, 'win-visible', visible);
}
};
var WinGeneration = (contextPanel.SfWinGeneration || 0) + 1;
contextPanel.SfWinGeneration = WinGeneration;
var WinTick = function (generation) {
if (generation !== WinGeneration || generation !== contextPanel.SfWinGeneration)
return;
try {
WinApply();
} catch (error) {
}
var root = find('HudWinPanel');
var delay = root && WinHasClass(root, 'winpanel-basic-round-result-visible') ? 0.03 : 0.1;
S.Schedule(delay, function () {
WinTick(generation);
});
};
WinTick(WinGeneration);

})(); } catch (e) { K.err.push("winpanel: " + e); }
try { (function () {
// CS:GO's scoreboard (before 2018) as a skin on the game's own one: same panels, so clicks, sorting and the name fx keep
// working. The source folder has no scoreboard: the look is redrawn, with the team logos it has.
var Sb = {
back: 'gradient(linear, 0% 0%, 0% 100%, from(#0b0e12f2), to(#14181df2))',
head: '#ffffff', label: '#8b9299', line: '1px solid #ffffff18',
CT: { text: '#a9cdf0', row: '#22364a99', alt: '#2a415899', me: '#4a7aa8b3', logo: 'teamct', info: 'id-sb-team__info--ct' },
TERRORIST: { text: '#e6cf86', row: '#40381f99', alt: '#4b422499', me: '#8c7734b3', logo: 'teamt', info: 'id-sb-team__info--t' },
};
var SbText = function (label, size, color, weight) {
if (!label)
return;
sty(label).fontFamily = 'Stratum2';
sty(label).fontWeight = weight || 'bold';
sty(label).fontSize = size + 'px';
if (color)
sty(label).color = color;
};
// CS:GO's order is kills, assists, deaths: the assists column goes before the deaths one, at the same place in every row
var SbSwap = function (set, at) {
if (!set || !(at >= 0) || set.SbSwapped)
return;
set.SbSwapped = true;
before(set, set.GetChild(at + 1), set.GetChild(at));
};
var SbHeader = function (board) {
var at = {};
for (var n = 0; n < 4; ++n) {
var set = board.FindChildTraverse('id-sb-labels-set-' + n);
if (!set)
break;
for (var c = 0; set.SbAt === undefined && c + 1 < set.GetChildCount(); ++c)
if (set.GetChild(c).id === 'id-sb-deaths' && set.GetChild(c + 1).id === 'id-sb-assists')
set.SbAt = c;
SbSwap(set, set.SbAt);
at[n] = set.SbAt;
}
var row = board.FindChildTraverse('id-sb-players-table__labels-row__inner');
if (row)
for (var label of row.FindChildrenWithClassTraverse('sort-dir').concat(SbLabels(row, [])))
SbText(label, 12, Sb.label);
return at;
};
var SbLabels = function (panel, out) {
for (var child of panel.Children())
if (child.paneltype === 'Label')
out.push(child);
else
SbLabels(child, out);
return out;
};
var SbRow = function (row, team, odd, mine, at) {
var inner = row.GetChild(0);
if (!inner)
return;
sty(inner).backgroundColor = mine ? team.me : odd ? team.alt : team.row;
for (var c = 0; c < inner.GetChildCount(); ++c) {
var cell = inner.GetChild(c);
sty(cell).backgroundColor = '#00000000';
if (cell.id !== 'id-sb-row__set-container')
continue;
for (var n in at) {
var set = cell.FindChild('id-sb-set-' + n);
if (!set)
continue;
SbSwap(set, at[n]);
for (var stat of set.Children()) {
sty(stat).backgroundColor = '#00000000';
SbText(stat.FindChild('label'), 17, team.text);
}
}
}
var name = inner.FindChildTraverse('name');
SbText(name, 17, team.text);
var score = inner.GetChild(inner.GetChildCount() - 1);
sty(score).backgroundColor = '#00000059';
SbText(score.FindChild('label'), 17, Sb.head);
};
var SbTeam = function (board, side, at) {
var team = Sb[side], table = board.FindChildTraverse('players-table-' + side);
if (!table)
return;
var mine = 'player-' + GameStateAPI.GetLocalPlayerXuid(), rows = table.Children();
for (var n = 0; n < rows.length; ++n)
SbRow(rows[n], team, n % 2 === 1, rows[n].id === mine, at);
var info = board.FindChildTraverse(team.info);
if (!info)
return;
K.PaintArt(info, team.logo, {size: '46px 46px', position: 'center center'});
sty(info.MvArt).horizontalAlign = 'left';
sty(info.MvArt).borderRadius = '50%';
sty(info.GetParent()).backgroundImage = 'none';
sty(info).border = '0px solid #00000000';
sty(info).boxShadow = 'none';
sty(info).height = '56px';
for (var score of info.Children())
if (score.paneltype === 'Label') {
SbText(score, 46, team.text);
sty(score).horizontalAlign = 'right';
sty(score).textAlign = 'right';
sty(score).textShadow = '0px 1px 3px 1.0 #000000c0';
}
var texts = info.GetParent().Children().filter(function (panel) { return panel.paneltype === 'Label'; });
SbText(texts[0], 12, team.text);
SbText(texts[1], 13, Sb.label, 'medium');
sty(texts[1]).opacity = '1.0';
};
var SbTick = function () {
try {
var root = find('Scoreboard');
// closed, the game detaches the board and keeps it for the next time: only its container's size tells
var board = root && root.actuallayoutwidth > 0 ? find('ScoreboardPanel') : null;
// the alerts are drawn over the scoreboard's title
for (var id of ['Alert', 'Hint']) {
var alert = find(id);
if (alert)
sty(alert).visibility = board ? 'collapse' : 'visible';
}
if (board) {
sty(board).backgroundImage = 'none';
sty(board).backgroundColor = Sb.back;
sty(board).border = '1px solid #00000080';
sty(board).borderRadius = '0px';
SbText(board.FindChildTraverse('id-sb-meta__labels__mode-map'), 22, Sb.head);
SbText(board.FindChildTraverse('id-sb-meta__musickit-name'), 13, Sb.label, 'medium');
for (var half of ['1h', '2h', 'ot'])
for (var label of SbLabels(board.FindChildTraverse('id-sb-timeline__score_' + half) || board, []))
if (label.GetParent().id.indexOf('id-sb-timeline') === 0)
SbText(label, 13);
var at = SbHeader(board);
SbTeam(board, 'CT', at);
SbTeam(board, 'TERRORIST', at);
}
} catch (error) {
contextPanel.SbError = String(error);
}
S.Schedule(0.1, SbTick);
};
SbTick();

})(); } catch (e) { K.err.push("scoreboard: " + e); }
return K.err.length ? K.err.join(" / ") : 1;