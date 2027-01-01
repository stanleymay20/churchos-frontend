"""Generates every environment texture and the terrain mesh. No third-party images."""
import pathlib, numpy as np
from numba import njit
from scipy.ndimage import gaussian_filter, zoom
from PIL import Image
ROOT = pathlib.Path(__file__).resolve().parents[2]; OUT = ROOT/'public/textures'; rs = np.random.RandomState(12)

def tile(n, cells, seed):
    """Tileable gradient noise in -1..1."""
    r = np.random.RandomState(seed); a = r.rand(cells, cells)*2*np.pi; g = np.stack([np.cos(a), np.sin(a)], -1)
    p = np.arange(n)*cells/n; i = p.astype(int); f = p-i; u = f*f*f*(f*(f*6-15)+10)
    def d(ix, iy, ox, oy): q = g[(iy % cells)[:, None], (ix % cells)[None, :]]; return q[..., 0]*(f[None, :]-ox)+q[..., 1]*(f[:, None]-oy)
    a, b, c, e = d(i, i, 0, 0), d(i+1, i, 1, 0), d(i, i+1, 0, 1), d(i+1, i+1, 1, 1)
    return ((a*(1-u)+b*u)*(1-u[:, None])+(c*(1-u)+e*u)*u[:, None])*1.5
def fbm(n, cells, octaves, seed, gain=.5): return sum(tile(n, cells*2**o, seed+o)*gain**o for o in range(octaves) if cells*2**o <= n//2)
def normal(h, strength):
    dx = (np.roll(h, -1, 1)-np.roll(h, 1, 1))*strength; dy = (np.roll(h, -1, 0)-np.roll(h, 1, 0))*strength
    v = np.stack([-dx, dy, np.ones_like(h)], -1); return ((v/np.linalg.norm(v, axis=-1, keepdims=True)*.5+.5)*255).astype(np.uint8)
def save(name, a, q=84): Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(OUT/f'{name}.webp', quality=q, method=6)
def ramp(t, *stops):
    t = np.clip(t, 0, 1); x = np.linspace(0, 1, len(stops)); s = np.array(stops, float); return np.stack([np.interp(t, x, s[:, k]) for k in range(3)], -1)
def lin(a): return (a-a.min())/(a.max()-a.min())

def sand(n=1024):
    h = fbm(n, 4, 7, 1, .55); rip = np.sin((np.arange(n)[:, None]/n*22+tile(n, 3, 40)*1.6+tile(n, 7, 41)*.5)*2*np.pi)*.10*(.5+.5*tile(n, 2, 44))
    h = h*.5+rip; stones = np.zeros((n, n)); yy, xx = np.mgrid[0:n, 0:n]
    for _ in range(900):
        x, y = rs.rand(2)*n; r = 1.5+rs.rand()**4*11; dx = (xx[0]-x+n/2) % n-n/2; dy = (yy[:, 0]-y+n/2) % n-n/2
        ix = np.where(np.abs(dx) < r*1.4)[0]; iy = np.where(np.abs(dy) < r*1.4)[0]; a = rs.rand()*3; X, Y = np.meshgrid(dx[ix], dy[iy])
        u = (X*np.cos(a)+Y*np.sin(a))/r; v = (Y*np.cos(a)-X*np.sin(a))/(r*(.6+.4*rs.rand())); b = np.sqrt(np.clip(1-(np.abs(u)**2.6+np.abs(v)**2.6), 0, 1))*r/9
        stones[np.ix_(iy, ix)] = np.maximum(stones[np.ix_(iy, ix)], b)
    grain = gaussian_filter(rs.randn(n, n), .7, mode='wrap'); H = h+stones*1.1+grain*.035
    c = ramp(lin(h)+grain*.05, (150, 112, 74), (187, 148, 104), (206, 170, 126), (217, 186, 145)); m = np.clip(stones*3, 0, 1)[..., None]
    c = c*(1-m)+ramp(lin(fbm(n, 24, 3, 9)), (112, 82, 62), (150, 116, 92), (172, 146, 122))*m; occ = 1-np.clip(gaussian_filter(stones, 5, mode='wrap')-stones, 0, .3)*.35
    save('sand_color', c*occ[..., None]); save('sand_normal', normal(H, 7), 80)
def weave(name, n, threads, stops, seed, slub, strength):
    y, x = np.mgrid[0:n, 0:n]/n*threads; jx = tile(n, 8, seed)*slub; jy = tile(n, 8, seed+1)*slub
    a = np.abs(np.sin(np.pi*(x+jx)))**.6; b = np.abs(np.sin(np.pi*(y+jy)))**.6; over = (np.floor(x+jx)+np.floor(y+jy)) % 2
    h = np.where(over > .5, a*.75+b*.25, b*.75+a*.25); streak = tile(n, 4, seed+3)*.10+np.repeat(gaussian_filter(rs.randn(n), 1.4, mode='wrap')[None], n, 0)*.10+np.repeat(gaussian_filter(rs.randn(n), 1.4, mode='wrap')[:, None], n, 1)*.10
    save(f'{name}_color', ramp(h*.55+.35+streak, *stops)); save(f'{name}_normal', normal(h, strength), 78)
def embroidered(n=1024):
    x = (np.arange(n)/n*8); band = np.floor(x).astype(int); f = x-band; col = np.array([(38, 58, 116), (84, 42, 104), (142, 34, 44), (222, 210, 184)], float)[band % 4]
    y = np.arange(n)/n*8; t = 64; yy, xx = np.mgrid[0:n, 0:n]; th = (np.sin(xx/n*t*2*np.pi)*np.sin(yy/n*t*2*np.pi)*.5+.5)
    c = np.repeat(col[None], n, 0)*(.82+.24*th[..., None]); fy = (y[:, None]+(band[None, :] % 2)*.5) % 1; d = np.abs(f[None, :]-.5)/.30+np.abs(fy-.5)/.36
    motif = np.clip((1-d)*9, 0, 1)*np.clip((d-.34)*9, 0, 1)+np.clip((.20-d)*12, 0, 1); edge = np.clip(1-np.abs(f-.03)/.022, 0, 1)[None, :]
    g = np.maximum(motif, edge)[..., None]; stitch = .72+.28*np.sin((xx+yy)/n*t*2*np.pi*1.5)[..., None]; c = c*(1-g)+np.array([196, 150, 70])*stitch*g
    save('embroidery_color', c*(.94+.10*tile(n, 6, 5))[..., None]); save('embroidery_normal', normal(th*.35+g[..., 0]*1.1*stitch[..., 0], 2.2), 78)
def hammered(n=512):
    h = np.zeros((n, n)); yy, xx = np.mgrid[0:n, 0:n]
    for _ in range(700):
        x, y = rs.rand(2)*n; r = 14+rs.rand()*20; d = ((xx-x+n/2) % n-n/2)**2+((yy-y+n/2) % n-n/2)**2; h = np.minimum(h, -(1-np.clip(d/r**2, 0, 1))**1.5*(.5+rs.rand()*.5))
    h = gaussian_filter(h, 1.6, mode='wrap')+fbm(n, 12, 4, 20)*.05; save('hammered_normal', normal(h, 5), 80); ro = 120+fbm(n, 5, 5, 31)*20+gaussian_filter(rs.randn(n, n), 1, mode='wrap')*5
    save('metal_rough', np.stack([np.full((n, n), 255), ro, np.full((n, n), 255)], -1), 80)
@njit(cache=True)
def erode(h, drops, seed):
    np.random.seed(seed); n = h.shape[0]
    for _ in range(drops):
        x = np.random.random()*(n-3)+1; y = np.random.random()*(n-3)+1; dx = dy = 0.; sp = 1.; w = 1.; sed = 0.
        for _ in range(64):
            i = int(x); j = int(y); u = x-i; v = y-j; a = h[j, i]; b = h[j, i+1]; c = h[j+1, i]; d = h[j+1, i+1]
            gx = (b-a)*(1-v)+(d-c)*v; gy = (c-a)*(1-u)+(d-b)*u; old = a*(1-u)*(1-v)+b*u*(1-v)+c*(1-u)*v+d*u*v
            dx = dx*.08-gx*.92; dy = dy*.08-gy*.92; l = (dx*dx+dy*dy)**.5
            if l < 1e-6: break
            dx /= l; dy /= l; x += dx; y += dy
            if x < 1 or y < 1 or x >= n-2 or y >= n-2: break
            i2 = int(x); j2 = int(y); u2 = x-i2; v2 = y-j2; new = h[j2, i2]*(1-u2)*(1-v2)+h[j2, i2+1]*u2*(1-v2)+h[j2+1, i2]*(1-u2)*v2+h[j2+1, i2+1]*u2*v2; dh = new-old
            cap = max(-dh, .004)*sp*w*7
            if sed > cap or dh > 0: q = min(dh, sed) if dh > 0 else (sed-cap)*.3; sed -= q; s = q
            else: q = min((cap-sed)*.28, -dh); sed += q; s = -q
            h[j, i] += s*(1-u)*(1-v); h[j, i+1] += s*u*(1-v); h[j+1, i] += s*(1-u)*v; h[j+1, i+1] += s*u*v
            sp = max(0., sp*sp-dh*3)**.5; w *= .985
def terrain(n=768, size=1500.):
    """Height field in metres. The camp is at the centre; the mountain stands to the west (-x)."""
    ax = np.linspace(-size/2, size/2, n); X, Z = np.meshgrid(ax, ax); ridge = lambda c, o, s: sum((1-np.abs(tile(n, c*2**k, s+k)))**2*.5**k for k in range(o))
    r = ridge(5, 6, 60); warp = tile(n, 3, 90)*90; peak = np.exp(-(((X+470+warp*.4)/175)**2+((Z+15+warp)/230)**2)); west = np.exp(-((X+560)/210)**2)*(.55+.45*tile(n, 4, 95)); side = np.exp(-((np.abs(Z)-620)/170)**2)*.42*np.clip((420-X)/500, 0, 1)
    h = peak*(150+r*95)+west*r*62+side*r*80; R = np.hypot(X, Z); flat = np.clip((R-95)/230, 0, 1); flat = flat*flat*(3-2*flat); h = h*flat; g = h/3.
    erode(g, 420000, 3); h = gaussian_filter(g, .55)*3; h = h*flat+fbm(n, 24, 4, 70)*1.6*np.clip((R-70)/80, 0, 1); h = np.maximum(h, -1.5); return X, Z, h
def terrain_files():
    n = 768; size = 1500.; X, Z, h = terrain(n, size); gy, gx = np.gradient(h, size/(n-1)); slope = np.hypot(gx, gy); v = np.stack([-gx, gy, np.ones_like(h)], -1); v /= np.linalg.norm(v, axis=-1, keepdims=True)
    big = 1024; z = lambda a: zoom(a, big/n, order=1); strata = np.sin(h*.55+tile(n, 6, 77)*5)*.10; t = np.clip(slope*.62+strata+fbm(n, 30, 4, 81)*.22, 0, 1); rock = ramp(np.clip(lin(h)*.5+fbm(n, 8, 5, 85)*.5+.35, 0, 1), (92, 54, 42), (132, 80, 60), (166, 108, 80), (190, 138, 106))
    sandc = ramp(.5+fbm(n, 10, 5, 88)*.6, (168, 128, 88), (196, 158, 114), (210, 176, 134)); k = np.clip((t-.20)*3.2, 0, 1)[..., None]; cav = np.clip(1+(h-gaussian_filter(h, 5))*.055, .55, 1.25)[..., None]; c = (sandc*(1-k)+rock*k)*cav
    save('terrain_color', np.stack([z(c[..., i]) for i in range(3)], -1), 86); save('terrain_normal', np.stack([z((v[..., i]*.5+.5)*255) for i in range(3)], -1), 84)
    m = 181; q = zoom(h, m/n, order=1); np.round(np.clip(q, -20, 900)*64).astype('<i2').tofile(OUT/'terrain_height.bin'); print('peak', h.max(), 'mesh', m)
def rock(n=512):
    h = fbm(n, 5, 7, 101, .58)+(1-np.abs(tile(n, 6, 120)))*.35; save('rock_color', ramp(lin(h)*.8+fbm(n, 30, 3, 130)*.2+.1, (88, 56, 44), (138, 92, 70), (178, 130, 100))); save('rock_normal', normal(h, 6), 80)
def smoke(n=256):
    yy, xx = np.mgrid[-1:1:n*1j, -1:1:n*1j]; a = np.clip(1-np.hypot(xx, yy), 0, 1)**1.4*np.clip(.62+fbm(n, 4, 5, 140)*.9, 0, 1); im = np.zeros((n, n, 4), np.uint8); im[..., :3] = 255; im[..., 3] = np.clip(a*255, 0, 255); Image.fromarray(im).save(OUT/'smoke.webp', quality=80)
def haircloth(n=1024):
    """Goat-hair cloth as woven strips sewn edge to edge: fine cross threads, streaks of lighter hair, a stitched seam."""
    yy, xx = np.mgrid[0:n, 0:n]; r = np.random.RandomState(77); per = 5; row = yy//per; shift = gaussian_filter(r.randn(n, n), (1, 60), mode='wrap'); shift /= shift.std()
    strip = (xx*2)//n; inside = (xx % (n//2))/(n//2); seam = np.exp(-((np.minimum(inside, 1-inside))*n/2/5)**2)
    tone = r.rand(n//per+1, 2)[row, strip]; band = np.isin((row+strip*7) % 51, (4, 5, 9))*.5; long = gaussian_filter(r.rand(n, n), (.6, 26), mode='wrap'); long = lin(long)
    round_ = np.abs(np.sin((yy+shift*.8)/per*np.pi)); over = np.sin((xx/4+row*np.pi)); h = round_*.7+over*.22*round_+long*.35-seam*.9
    save('goat_color', ramp(.10+tone*.26+long*.34+band*.55+round_*.10-seam*.25+fbm(n, 3, 3, 78)*.12, (30, 22, 18), (62, 46, 37), (96, 75, 59), (150, 126, 100))); Image.fromarray(normal(gaussian_filter(h, .7, mode='wrap'), 1.5)).save(OUT/'goat_normal.webp', quality=88)
if __name__ == '__main__':
    sand(); weave('linen', 512, 40, [(176, 158, 126), (222, 208, 178), (242, 233, 210)], 200, .5, 2.4); haircloth()
    embroidered(); hammered(); rock(); smoke(); terrain_files()
