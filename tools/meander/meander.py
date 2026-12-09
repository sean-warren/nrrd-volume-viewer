#!/usr/bin/env python3
"""Grow a meandering, space-filling curve inside arbitrary walls.

Two generators (--mode):

tree (default): scatter points through the region, join them into a random
branching tree, and trace a closed loop midway between that tree and the
"fences" separating branches. Every branch becomes a knobby lobe, so the loop
is constantly branching and doubling back, with hand-drawn unevenness.

grow: a growing elastic rod confined to a box ("differential growth"); smoother
and more regular, with longer runs:

  * the curve is a chain of nodes joined by springs with a fixed rest length
  * a bending term keeps it smooth (stiffer -> rounder, fatter lobes)
  * nodes that are far apart along the chain but close in space repel, which
    is what keeps a constant gap between neighbouring strands
  * the walls are a signed distance field that pushes nodes back inside
  * the strand is pre-curled: it has a built-in curvature that flips sign at
    random, so it cannot lie straight and keeps branching into short lobes
  * new nodes are inserted at random wherever the curve is not yet crowded, so
    the rod keeps lengthening, buckles, and folds until the space is jammed

Walls can be a built-in shape, a JSON file of polygons (even-odd fill, so a
polygon inside another is a hole/obstacle), or a black/white mask image.

    python meander.py --shape square --gap 6 --seed 4 --out loop.svg --png loop.png
    python meander.py --walls room.json --gap 3 --seed 7 --outline --out room.svg
    python meander.py --mask logo.png --mode grow --curves 3 --out logo.svg

Requires numpy, scipy and contourpy (installed with matplotlib). matplotlib
itself is only needed for --png and --mask.
"""
import argparse
import json
import math

import numpy as np
from scipy import ndimage
from scipy.spatial import cKDTree


# ----------------------------------------------------------------- walls ---

def preset(name):
    """Built-in wall shapes, each a list of polygons in a ~100 unit box."""
    t = np.linspace(0, 2 * np.pi, 180, endpoint=False)
    circle = lambda cx, cy, r: np.c_[cx + r * np.cos(t), cy + r * np.sin(t)]
    if name == "square":
        return [np.array([[0, 0], [100, 0], [100, 100], [0, 100]], float)]
    if name == "circle":
        return [circle(50, 50, 50)]
    if name == "L":
        return [np.array([[0, 0], [100, 0], [100, 45], [45, 45], [45, 100], [0, 100]], float)]
    if name == "ring":  # disc with an off-centre round obstacle
        return [circle(50, 50, 50), circle(60, 55, 16)]
    if name == "pillars":  # box with obstacles
        return [np.array([[0, 0], [120, 0], [120, 80], [0, 80]], float),
                circle(30, 28, 9), circle(62, 52, 12), circle(95, 25, 8),
                np.array([[84, 50], [104, 50], [104, 66], [84, 66]], float)]
    if name == "blob":
        r = 38 + 7 * np.sin(3 * t + 0.5) + 5 * np.sin(5 * t + 2) + 3 * np.sin(2 * t)
        return [np.c_[50 + r * np.cos(t), 50 + r * np.sin(t)]]
    raise SystemExit(f"unknown shape {name!r}")


PRESETS = ["square", "circle", "L", "ring", "pillars", "blob"]


class Walls:
    """Allowed region as a signed distance field on a grid (positive inside)."""

    def __init__(self, inside, origin, cell, polygons=None):
        self.origin = np.asarray(origin, float)   # world xy of pixel (0, 0)
        self.cell = cell                          # world units per pixel
        self.polygons = polygons
        self.inside = inside
        self.sdf = (ndimage.distance_transform_edt(inside)
                    - ndimage.distance_transform_edt(~inside)) * cell
        gy, gx = np.gradient(self.sdf, cell)
        self.gx, self.gy = gx, gy
        h, w = inside.shape
        self.size = np.array([w, h]) * cell

    @classmethod
    def from_polygons(cls, polygons, res=600):
        polygons = [np.asarray(p, float) for p in polygons]
        pts = np.vstack(polygons)
        lo, hi = pts.min(0), pts.max(0)
        cell = (hi - lo).max() / res
        lo = lo - 3 * cell
        w, h = np.ceil((hi + 3 * cell - lo) / cell).astype(int)
        x = lo[0] + (np.arange(w) + 0.5) * cell
        y = lo[1] + (np.arange(h) + 0.5) * cell
        X, Y = np.meshgrid(x, y)
        inside = np.zeros((h, w), bool)
        for poly in polygons:  # even-odd rule across all polygons
            for (x0, y0), (x1, y1) in zip(poly, np.roll(poly, -1, axis=0)):
                if y0 == y1:
                    continue
                cross = ((y0 > Y) != (y1 > Y)) & (X < x0 + (Y - y0) * (x1 - x0) / (y1 - y0))
                inside ^= cross
        walls = cls(inside, lo + 0.5 * cell, cell, polygons)
        walls.bounds = (pts.min(0), pts.max(0))
        return walls

    @classmethod
    def from_mask(cls, path, res=600):
        import matplotlib.image as mpimg
        img = np.asarray(mpimg.imread(path), float)
        if img.ndim == 3:
            alpha = img[..., 3] if img.shape[2] == 4 else 1.0
            img = img[..., :3].mean(-1) * alpha
        if img.max() > 1:
            img = img / 255.0
        zoom = min(1.0, res / max(img.shape))
        if zoom < 1:
            img = ndimage.zoom(img, zoom, order=1)
        inside = np.pad(img > 0.5, 3)  # white = allowed; pad so the edge is a wall
        walls = cls(inside, (-3.0, -3.0), 1.0)
        walls.bounds = (np.zeros(2), np.array(img.shape[::-1], float))
        return walls

    def _sample(self, field, p):
        ij = ((p - self.origin) / self.cell).T
        return ndimage.map_coordinates(field, [ij[1], ij[0]], order=1, mode="nearest")

    def distance(self, p):
        return self._sample(self.sdf, p)

    def normal(self, p):
        n = np.c_[self._sample(self.gx, p), self._sample(self.gy, p)]
        return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)

    def outlines(self):
        """Wall outlines as a list of closed polylines, for drawing."""
        if self.polygons is not None:
            return self.polygons
        import matplotlib
        matplotlib.use("Agg")
        import matplotlib.pyplot as plt
        fig = plt.figure()
        cs = plt.contour(self.sdf, levels=[0.0])
        segs = [s * self.cell + self.origin for s in cs.allsegs[0] if len(s) > 2]
        plt.close(fig)
        return segs


# ------------------------------------------------------------ simulation ---

def grow(walls, gap, *, curves=1, closed=True, stiffness=3.0, fill=0.8, curl=1.5, curl_length=1.5, variation=0.6, variation_scale=3.0, wall_gap=None,
         max_iters=8000, seed=0, seed_points=None, on_frame=None, verbose=True,
         init=None, growth=True):
    """Return a list of (n, 2) arrays: the grown curves.

    gap        centre-to-centre distance between neighbouring strands
    stiffness  bending stiffness; ~0.3 is floppy and wiggly, ~4 is fat lobes
    curl       built-in curvature of the strand, in units of 1/gap, whose sign
               flips at random every ~curl_length gaps. A pre-curled strand cannot
               lie straight, so it keeps folding into short lobes; 0 = long runs
    variation  how uneven the spacing is: the gap is multiplied by a smooth random
               field ranging over roughly exp(+-variation), with blobs about
               variation_scale gaps across. Lobe curvature varies with it too.
               0 = perfectly even
    fill       packing density, 0.3..1; lower leaves looser, less regular gaps
    wall_gap   clearance to the walls (default 0.6 * gap)
    """
    rng = np.random.default_rng(seed)
    rest = gap * 0.3                      # spring rest length
    skip = int(gap / rest)                # chain neighbours exempt from repulsion
    wall_gap = gap * 0.6 if wall_gap is None else wall_gap
    k_spring, k_tension, k_bend, k_repel, k_wall = 0.3, 0.03, 0.04 * stiffness, 0.6, 1.0
    dt = min(1.0, 1.8 / (4 * k_spring + 4 * k_tension + 16 * k_bend))   # explicit-step stability
    grow_rate, crowd_limit = 0.02, 0.6
    max_step = 0.25 * rest
    sense = gap / max(fill, 0.3)          # growth stops once another strand is this close
    growing = growth

    # --- seeds: a short squiggle at each seed point (default: random interior)
    ys, xs = np.nonzero(walls.sdf > wall_gap + gap)
    if len(xs) == 0:
        raise SystemExit("gap is too large for these walls")
    chains = [np.array(c, float) for c in init] if init is not None else []
    for c in range(0 if init is not None else curves):
        if seed_points and c < len(seed_points):
            centre = np.asarray(seed_points[c], float)
        else:
            i = rng.integers(len(xs))
            centre = walls.origin + np.array([xs[i], ys[i]]) * walls.cell
        a = rng.uniform(0, 2 * np.pi)
        if closed:
            t = np.linspace(0, 2 * np.pi, 8, endpoint=False)
            pts = centre + rest * 8 / (2 * np.pi) * np.c_[np.cos(t), np.sin(t)]
        else:
            s = (np.arange(6) - 2.5) * rest
            pts = centre + np.outer(s, [np.cos(a), np.sin(a)])
        chains.append(pts + rng.normal(0, 0.05 * rest, pts.shape))

    # smooth random field in [-1, 1] that makes the spacing uneven from place to place
    noise = ndimage.gaussian_filter(rng.normal(size=walls.sdf.shape), variation_scale * gap / walls.cell / 2.5)
    noise = np.clip(noise / (2 * noise.std()), -1, 1)
    max_scale = math.exp(variation)

    # built-in ("pre-curled") curvature per node: sign flips at random along the strand
    k0 = curl / gap * rest ** 2
    p_flip = rest / (curl_length * gap)
    curl_mag = lambda n: np.exp(variation * rng.normal(0, 0.7, n))
    curls = [k0 * 0.2 * rng.choice([-1.0, 1.0], len(c)) for c in chains]   # seed: nearly uncurled

    quiet = 0
    for it in range(max_iters):
        sizes = [len(c) for c in chains]
        P = np.vstack(chains)
        F = np.zeros_like(P)
        cid = np.repeat(np.arange(len(chains)), sizes)
        idx = np.concatenate([np.arange(n) for n in sizes])
        crowd = np.zeros(len(P))

        # strand-strand repulsion
        scale = np.maximum(np.exp(variation * walls._sample(noise, P)), 0.85)   # local gap multiplier
        pairs = cKDTree(P).query_pairs(sense * max_scale, output_type="ndarray")
        if len(pairs):
            i, j = pairs.T
            di = np.abs(idx[i] - idx[j])
            if closed:
                di = np.minimum(di, np.asarray(sizes)[cid[i]] - di)
            sc = 0.5 * (scale[i] + scale[j])
            keep = (cid[i] != cid[j]) | (di > skip * sc)
            i, j, di, sc = i[keep], j[keep], di[keep], sc[keep]
            d = P[i] - P[j]
            dist = np.maximum(np.linalg.norm(d, axis=1), 1e-9)
            f = (k_repel * np.clip(1.0 - dist / (gap * sc), 0, None) / dist)[:, None] * d
            np.add.at(F, i, f)
            np.add.at(F, j, -f)
            far = (cid[i] != cid[j]) | (di > 3 * skip * sc)   # a different strand, not own bend
            mag = np.clip(1.0 - dist / (sense * sc), 0, None)[far]
            np.add.at(crowd, i[far], mag)
            np.add.at(crowd, j[far], mag)

        # walls
        dw = walls.distance(P)
        wg = wall_gap * np.sqrt(scale)
        push = np.clip((wg - dw) / wg, 0, 3)
        F += (k_wall * push * gap * 0.3)[:, None] * walls.normal(P)
        crowd += 2 * push

        # springs + bending, per chain
        start = 0
        for ci, n in enumerate(sizes):
            sl = slice(start, start + n)
            p = P[sl]
            nxt = np.roll(p, -1, 0) - p
            ln = np.maximum(np.linalg.norm(nxt, axis=1), 1e-9)
            fs = (k_spring * (ln - rest) / ln)[:, None] * nxt
            lap = np.roll(p, -1, 0) + np.roll(p, 1, 0) - 2 * p
            if not closed:
                fs[-1] = 0
                lap[0] = lap[-1] = 0     # free ends: no moment
            if k0:
                tan = np.roll(p, -1, 0) - np.roll(p, 1, 0)
                tan /= np.maximum(np.linalg.norm(tan, axis=1, keepdims=True), 1e-9)
                lap = lap - curls[ci][:, None] * np.c_[-tan[:, 1], tan[:, 0]]
                if not closed:
                    lap[0] = lap[-1] = 0
            bend = 2 * lap - np.roll(lap, -1, 0) - np.roll(lap, 1, 0)   # -biharmonic
            if not closed:
                bend[0], bend[-1] = -lap[1], -lap[-2]
            F[sl] += fs - np.roll(fs, 1, 0) + k_tension * lap + k_bend * bend
            start += n

        # overdamped step, clamped for stability
        F *= dt
        if growing:   # a little thermal jiggle so a straight, compressed rod can buckle
            F += rng.normal(0, 0.01 * rest, F.shape)
        step = np.linalg.norm(F, axis=1)
        F *= np.minimum(1.0, max_step / np.maximum(step, 1e-9))[:, None]
        P = P + F
        outside = walls.distance(P) < 0
        if outside.any():   # hard safety net: never leave the allowed region
            P[outside] += walls.normal(P[outside]) * (-walls.distance(P[outside]) + walls.cell)[:, None]

        # growth: split random edges that still have room around them
        new_chains, inserted, start = [], 0, 0
        for ci, n in enumerate(sizes):
            p, cr = P[start:start + n], crowd[start:start + n]
            start += n
            m = n if closed else n - 1
            a, b = p[:m], np.roll(p, -1, 0)[:m]
            room = np.maximum(cr[:m], np.roll(cr, -1)[:m]) < crowd_limit
            ln = np.linalg.norm(b - a, axis=1)
            split = growing & room & (rng.random(m) < grow_rate) & (ln > 0.75 * rest)
            split |= ln > 1.6 * rest
            if split.any():
                k = np.nonzero(split)[0]
                mid = 0.5 * (a[k] + b[k]) + rng.normal(0, 0.02 * rest, (len(k), 2))
                p = np.insert(p, k + 1, mid, axis=0)
                flip = rng.random(len(k)) < p_flip      # start a new lobe: new sign and tightness
                new = np.where(flip, -np.sign(curls[ci][k]) * k0 * curl_mag(len(k)), curls[ci][k])
                curls[ci] = np.insert(curls[ci], k + 1, new)
                inserted += len(k)
            new_chains.append(p)
        chains = new_chains

        quiet = 0 if inserted else quiet + 1
        if on_frame and it % 25 == 0:
            on_frame(it, chains)
        if verbose and it % 500 == 0:
            print(f"  iter {it:5d}  nodes {sum(len(c) for c in chains)}")
        if quiet > 400:     # jammed (or full enough) and relaxed
            break
    if verbose:
        print(f"  done at iter {it}, {sum(len(c) for c in chains)} nodes")
    return chains


# ------------------------------------------------------- tree-outline mode ---

def tree_loops(walls, gap, *, branching=1.0, bulb=0.15, knob=0.6, variation=0.4, even=3, wall_gap=None,
               seed=0, verbose=True):
    """Closed loops that trace the outline of a random branching tree.

    Scatter points evenly through the region, join them into a random spanning
    tree, fatten the tree into a blobby shape and return its outline. Every
    branch of the tree becomes a lobe, so the loop is constantly branching and
    doubling back, and the branch tips can be swollen into knobs.

    branching  0 = long winding corridors, 1 = short stubby side branches everywhere
    bulb       how much fatter the branch tips are than the necks (0 = none)
    variation  unevenness of point spacing and lobe width
    """
    from contourpy import contour_generator
    from scipy.spatial import Delaunay
    rng = np.random.default_rng(seed)
    cell = walls.cell
    s = 1.6 * gap                       # minimum tree node spacing (typical is ~1.3x this)
    r0 = 0.24 * s                       # tree half-thickness -> strands end up ~gap apart
    wall_gap = gap * 0.6 if wall_gap is None else wall_gap
    h, w = walls.sdf.shape

    noise = ndimage.gaussian_filter(rng.normal(size=(h, w)), 3 * gap / cell / 2.5)
    noise = np.clip(noise / (2 * noise.std()), -1, 1)
    local = np.exp(0.6 * variation * noise)          # spacing multiplier per pixel

    # --- evenly scattered points: dart throwing with a "blocked" raster
    ok = walls.sdf > wall_gap + r0
    blocked = ~ok
    ys, xs = np.nonzero(ok)
    pts = []
    for k in rng.permutation(len(xs)):
        y, x = ys[k], xs[k]
        if blocked[y, x]:
            continue
        pts.append((x, y))
        rad = s * local[y, x] / cell * rng.uniform(0.95, 1.0 + 0.25 * variation)
        R = int(rad) + 1
        y0, y1, x0, x1 = max(y - R, 0), min(y + R + 1, h), max(x - R, 0), min(x + R + 1, w)
        yy, xx = np.ogrid[y0:y1, x0:x1]
        blocked[y0:y1, x0:x1] |= (yy - y) ** 2 + (xx - x) ** 2 < rad * rad
    pix = np.array(pts, float)
    if len(pix) < 4:
        raise SystemExit("gap is too large for these walls")
    n = len(pix)

    yy, xx = np.mgrid[0:h, 0:w]
    grid_xy = np.c_[xx.ravel(), yy.ravel()]
    for _ in range(even):     # even out the spacing: move each point to the middle of its cell
        label = cKDTree(pix).query(grid_xy)[1].reshape(h, w)
        cm = np.array(ndimage.center_of_mass(ok, np.where(ok, label, -1), np.arange(n)))[:, ::-1]
        good = np.isfinite(cm).all(1)
        good[good] &= ok[cm[good, 1].round().astype(int), cm[good, 0].round().astype(int)]
        pix[good] = cm[good]
    label = cKDTree(pix).query(grid_xy)[1].reshape(h, w)   # nearest point

    # --- neighbour graph: Delaunay edges that are short and stay inside the walls
    tri = Delaunay(pix).simplices
    e = np.unique(np.sort(np.vstack([tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [0, 2]]]), axis=1), axis=0)
    a, b = pix[e[:, 0]], pix[e[:, 1]]
    length = np.linalg.norm(b - a, axis=1) * cell
    t = np.linspace(0, 1, 9)[None, :, None]
    along = a[:, None] + (b - a)[:, None] * t
    clear = ndimage.map_coordinates(walls.sdf, [along[..., 1], along[..., 0]], order=1).min(1)
    mid = (0.5 * (a + b)).astype(int)
    owner = label[np.clip(along[..., 1].round().astype(int), 0, h - 1), np.clip(along[..., 0].round().astype(int), 0, w - 1)]
    direct = ((owner == e[:, :1]) | (owner == e[:, 1:])).all(1)      # does not cut through a third cell
    inside_ok = (clear > wall_gap + 0.5 * r0) & direct
    spare = e[inside_ok][np.argsort(length[inside_ok])]   # for joining up stray pieces later
    e = e[(length < 1.45 * s * local[mid[:, 1], mid[:, 0]]) & inside_ok]
    nbrs = [[] for _ in range(n)]
    for i, j in e:
        nbrs[i].append(j)
        nbrs[j].append(i)

    # --- random spanning forest: mix of depth-first (long runs) and random (stubby branches)
    parent = np.full(n, -2)
    tree_edges = []
    for root in rng.permutation(n):
        if parent[root] != -2:
            continue
        parent[root] = -1
        active = [root]
        while active:
            k = rng.integers(len(active)) if rng.random() < branching else len(active) - 1
            i = active[k]
            free = [j for j in nbrs[i] if parent[j] == -2]
            if not free:
                active.pop(k)
                continue
            j = free[rng.integers(len(free))]
            parent[j] = i
            tree_edges.append((i, j))
            active.append(j)
    # join separate pieces with the shortest spare edges, so there is one loop per region
    comp = np.arange(n)

    def find(i):
        while comp[i] != i:
            comp[i] = comp[comp[i]]
            i = comp[i]
        return i

    for i, j in tree_edges:
        comp[find(i)] = find(j)
    for i, j in spare:
        if find(i) != find(j):
            comp[find(i)] = find(j)
            tree_edges.append((i, j))
    tree_edges = np.array(tree_edges)
    degree = np.bincount(tree_edges.ravel(), minlength=n)

    # --- the loop runs midway between the tree and a set of "fences": the borders
    #     between the cells of points the tree does NOT join, plus the real walls.
    #     Tree and fences interlock like two combs, so the result is one closed
    #     loop per tree that never touches itself.
    joined = np.sort(tree_edges, axis=1) @ np.array([n, 1])
    fence = walls.sdf <= 0
    for sl_a, sl_b in (((slice(None), slice(0, -1)), (slice(None), slice(1, None))),
                       ((slice(0, -1), slice(None)), (slice(1, None), slice(None)))):
        la, lb = label[sl_a], label[sl_b]
        cut = (la != lb) & ~np.isin(np.minimum(la, lb) * n + np.maximum(la, lb), joined)
        fence[sl_a] |= cut
        fence[sl_b] |= cut

    d_tree = np.full((h, w), 1e9)
    pad = int(s / cell) + 2
    for i, j in tree_edges:
        p, q = pix[i], pix[j]
        x0, x1 = int(min(p[0], q[0])) - pad, int(max(p[0], q[0])) + pad + 1
        y0, y1 = int(min(p[1], q[1])) - pad, int(max(p[1], q[1])) + pad + 1
        x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, w), min(y1, h)
        gy, gx = np.mgrid[y0:y1, x0:x1]
        d = q - p
        u = np.clip(((gx - p[0]) * d[0] + (gy - p[1]) * d[1]) / (d @ d), 0, 1)
        dist = np.hypot(gx - p[0] - u * d[0], gy - p[1] - u * d[1])
        d_tree[y0:y1, x0:x1] = np.minimum(d_tree[y0:y1, x0:x1], dist)
    d_tree = np.minimum(d_tree, pad)
    d_fence = ndimage.distance_transform_edt(~fence)

    # lobe width: tips of branches swell (bulb), everything varies a little (variation)
    fat = np.exp(variation * rng.normal(0, 0.35, n)) * np.where(degree <= 1, 1 + bulb, 1.0)
    fat = ndimage.gaussian_filter(np.clip(fat, 0.6, 1.8)[label], 0.5 * gap / cell)
    # knobs: the loop bulges out around every tree point, and in around every
    # "fence point" (where three cells meet), so both sides of the line are knobby
    def bumps(points, sigma):
        img = np.zeros((h, w))
        q = np.round(points).astype(int)
        q = q[(q[:, 0] >= 0) & (q[:, 0] < w) & (q[:, 1] >= 0) & (q[:, 1] < h)]
        np.add.at(img, (q[:, 1], q[:, 0]), 1.0)
        return ndimage.gaussian_filter(img, sigma) * 2 * np.pi * sigma ** 2

    A, B, C = pix[tri[:, 0]], pix[tri[:, 1]], pix[tri[:, 2]]
    dd = 2 * (A[:, 0] * (B[:, 1] - C[:, 1]) + B[:, 0] * (C[:, 1] - A[:, 1]) + C[:, 0] * (A[:, 1] - B[:, 1]))
    sq = [(P ** 2).sum(1) for P in (A, B, C)]
    cc = np.c_[(sq[0] * (B[:, 1] - C[:, 1]) + sq[1] * (C[:, 1] - A[:, 1]) + sq[2] * (A[:, 1] - B[:, 1])) / dd,
               (sq[0] * (C[:, 0] - B[:, 0]) + sq[1] * (A[:, 0] - C[:, 0]) + sq[2] * (B[:, 0] - A[:, 0])) / dd]
    amp = knob * 0.6 * s / cell
    sig = 0.3 * s / cell
    knobby = d_tree - amp * bumps(pix, sig)
    midway = knobby - (d_fence - amp * bumps(cc[np.isfinite(cc).all(1)], sig))
    # a band of constant width around the tree, but never past the midway line to a fence
    field = np.maximum(knobby - 0.5 * gap / cell * fat, midway)
    field = ndimage.gaussian_filter(field, 0.2 * gap / cell)       # round everything off
    field = np.minimum(field, d_tree - 0.25 * gap / cell)          # keep every neck open
    holes = ndimage.binary_fill_holes(field < 0) & (field >= 0)    # no islands inside a lobe
    field[holes] = -0.5
    field = np.maximum(field, (0.3 * gap - walls.sdf) / cell)      # keep clear of the walls

    loops = []
    for line in contour_generator(z=field).lines(0.0):
        if len(line) < 30 or not np.allclose(line[0], line[-1]):
            continue
        line = line[:-1]
        seg = np.linalg.norm(np.diff(np.vstack([line, line[:1]]), axis=0), axis=1)
        arc = np.concatenate([[0], np.cumsum(seg)])
        if arc[-1] * cell < 8 * gap:      # stray speck
            continue
        m = max(int(arc[-1] * cell / (0.3 * gap)), 12)             # resample evenly
        tt = np.arange(m) / m * arc[-1]
        closed_line = np.vstack([line, line[:1]])
        loop = np.c_[np.interp(tt, arc, closed_line[:, 0]), np.interp(tt, arc, closed_line[:, 1])]
        loops.append(loop * cell + walls.origin)
    if verbose:
        print(f"  {n} tree nodes, {len(loops)} loop(s)")
    return loops


# ---------------------------------------------------------------- output ---

def densify(pts, closed, k=5):
    """Lightly smooth pts and resample k times denser along a Catmull-Rom spline."""
    pts = np.array(pts)
    for _ in range(3):
        lap = np.roll(pts, -1, 0) + np.roll(pts, 1, 0) - 2 * pts
        if not closed:
            lap[0] = lap[-1] = 0
        pts += 0.25 * lap
    p = np.vstack([pts[-1], pts, pts[:2]]) if closed else np.vstack([pts[0], pts, pts[-1]])
    n = len(pts) if closed else len(pts) - 1
    p0, p1, p2, p3 = p[:n], p[1:n + 1], p[2:n + 2], p[3:n + 3]
    out = []
    for t in np.arange(k) / k:
        out.append(0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t ** 2
                          + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3))
    q = np.stack(out, 1).reshape(-1, 2)
    return q if closed else np.vstack([q, pts[-1]])


def smooth_path(pts, closed):
    """SVG path data for a Catmull-Rom spline through pts."""
    p = np.vstack([pts[-1], pts, pts[:2]]) if closed else np.vstack([pts[0], pts, pts[-1]])
    n = len(pts) if closed else len(pts) - 1
    d = [f"M{p[1][0]:.2f},{p[1][1]:.2f}"]
    for i in range(1, n + 1):
        c1 = p[i] + (p[i + 1] - p[i - 1]) / 6
        c2 = p[i + 1] - (p[i + 2] - p[i]) / 6
        d.append(f"C{c1[0]:.2f},{c1[1]:.2f} {c2[0]:.2f},{c2[1]:.2f} {p[i+1][0]:.2f},{p[i+1][1]:.2f}")
    return "".join(d) + ("Z" if closed else "")


def band_outline(pts, closed, width):
    """Edges of a band of the given width centred on pts: a list of closed polylines."""
    q = np.vstack([pts[-1], pts, pts[0]]) if closed else np.vstack([2 * pts[0] - pts[1], pts, 2 * pts[-1] - pts[-2]])
    t = q[2:] - q[:-2]
    t /= np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-9)
    nrm = np.c_[-t[:, 1], t[:, 0]] * width / 2
    left, right = pts + nrm, pts - nrm
    if closed:
        return [left, right]

    def cap(centre, start):   # semicircle from `start` round to the opposite side
        a0 = math.atan2(*(start - centre)[::-1])
        a = a0 - np.linspace(0, np.pi, 10)[1:-1]
        return centre + width / 2 * np.c_[np.cos(a), np.sin(a)]

    return [np.vstack([left, cap(pts[-1], left[-1]), right[::-1], cap(pts[0], right[0])])]


def stencil_pieces(pts, closed, width, count, bridge):
    """Cut shapes for a stencil: the band split into `count` pieces with uncut bridges between.

    A closed line cut all the way round would let the middle of the stencil fall
    out, so `count` strips, each `bridge` wide, are left uncut across the line,
    evenly spaced along it. The pieces have square ends.
    """
    pts = densify(pts, closed)
    q = np.vstack([pts, pts[:1]]) if closed else pts
    arc = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))])
    total = arc[-1]
    at = lambda t: np.c_[np.interp(t, arc, q[:, 0]), np.interp(t, arc, q[:, 1])]
    pieces = []
    for k in range(count):
        a = k * total / count + bridge / 2
        b = (k + 1) * total / count - bridge / 2
        mid = at(np.concatenate([[a], arc[(arc > a) & (arc < b)], [b]]))
        t = np.gradient(mid, axis=0)
        t /= np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-9)
        nrm = np.c_[-t[:, 1], t[:, 0]] * width / 2
        pieces.append(np.vstack([mid + nrm, (mid - nrm)[::-1]]))
    return pieces


def write_svg(path, walls, chains, closed, width, color, wall_color, background, outline=False, stencil=None,
              real=None):
    x0, y0 = walls.origin - walls.cell
    w, h = walls.size + 2 * walls.cell
    size = f'width="{900}" height="{900 * h / w:.0f}"'
    if real:      # true physical size: the walls' bounding box is exactly `real` wide
        (x0, y0), (w, h) = walls.bounds[0], walls.bounds[1] - walls.bounds[0]
        size = f'width="{real[0]:g}{real[1]}" height="{real[0] * h / w:.4g}{real[1]}"'
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0:.2f} {y0:.2f} {w:.2f} {h:.2f}" {size}>']
    if background != "none":
        out.append(f'<rect x="{x0:.2f}" y="{y0:.2f}" width="{w:.2f}" height="{h:.2f}" fill="{background}"/>')
    if wall_color != "none":
        dw = "".join("M" + "L".join(f"{x:.2f},{y:.2f}" for x, y in poly) + "Z" for poly in walls.outlines())
        out.append(f'<path d="{dw}" fill="none" stroke="{wall_color}" stroke-width="{width * 0.5:.3f}" '
                   'stroke-linejoin="round"/>')
    for c in chains:
        if stencil:
            d = "".join("M" + "L".join(f"{x:.2f},{y:.2f}" for x, y in e) + "Z"
                        for e in stencil_pieces(c, closed, width, *stencil))
            out.append(f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{width * 0.05:.3f}"/>')
        elif outline:
            d = "".join("M" + "L".join(f"{x:.2f},{y:.2f}" for x, y in e) + "Z"
                        for e in band_outline(densify(c, closed), closed, width))
            out.append(f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{width * 0.08:.3f}"/>')
        else:
            out.append(f'<path d="{smooth_path(c, closed)}" fill="none" stroke="{color}" '
                       f'stroke-width="{width:.3f}" stroke-linecap="round" stroke-linejoin="round"/>')
    out.append("</svg>")
    with open(path, "w") as f:
        f.write("\n".join(out))


def write_png(path, walls, chains, closed, width, color, wall_color, background, outline=False, stencil=None):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    w, h = walls.size
    fig = plt.figure(figsize=(8, 8 * h / w), dpi=150)
    ax = fig.add_axes([0, 0, 1, 1])
    pt = 8 * 72 / w   # points per world unit
    if wall_color != "none":
        for poly in walls.outlines():
            q = np.vstack([poly, poly[:1]])
            ax.plot(q[:, 0], q[:, 1], color=wall_color, lw=width * 0.5 * pt, solid_joinstyle="round")
    for c in chains:
        if stencil:     # preview: the openings, filled, i.e. what gets painted
            for e in stencil_pieces(c, closed, width, *stencil):
                ax.fill(e[:, 0], e[:, 1], color=color, lw=0)
            continue
        c = densify(c, closed)
        if outline:
            for e in band_outline(c, closed, width):
                q = np.vstack([e, e[:1]])
                ax.plot(q[:, 0], q[:, 1], color=color, lw=max(width * 0.08 * pt, 0.8))
            continue
        q = np.vstack([c, c[:1]]) if closed else c
        ax.plot(q[:, 0], q[:, 1], color=color, lw=width * pt, solid_capstyle="round", solid_joinstyle="round")
    ax.set_xlim(walls.origin[0], walls.origin[0] + w)
    ax.set_ylim(walls.origin[1] + h, walls.origin[1])   # y down, like SVG
    ax.set_aspect("equal")
    ax.axis("off")
    fig.savefig(path, facecolor=None if background == "none" else background,
                transparent=background == "none")
    plt.close(fig)


def write_tiled_pdf(path, walls, chains, closed, width, real_inches, paper):
    """Full-size paper template split across pages, for taping together and tracing."""
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    from matplotlib.backends.backend_pdf import PdfPages
    pw, ph = {"letter": (8.5, 11.0), "a4": (8.27, 11.69)}[paper]
    margin = 0.5
    tw, th = pw - 2 * margin, ph - 2 * margin              # printed area per page, inches
    lo, hi = walls.bounds
    upi = (hi[0] - lo[0]) / real_inches                    # drawing units per inch
    cols = math.ceil((hi[0] - lo[0]) / upi / tw - 1e-6)
    rows = math.ceil((hi[1] - lo[1]) / upi / th - 1e-6)
    edges = [e for c in chains for e in band_outline(densify(c, closed), closed, width)]
    with PdfPages(path) as pdf:
        for r in range(rows):
            for c in range(cols):
                fig = plt.figure(figsize=(pw, ph))
                ax = fig.add_axes([margin / pw, margin / ph, tw / pw, th / ph])
                for poly in walls.outlines():
                    q = np.vstack([poly, poly[:1]])
                    ax.plot(q[:, 0], q[:, 1], color="0.6", lw=1)
                for e in edges:
                    q = np.vstack([e, e[:1]]) if closed else e
                    ax.plot(q[:, 0], q[:, 1], color="black", lw=0.8)
                x0, y0 = lo[0] + c * tw * upi, lo[1] + r * th * upi
                ax.set_xlim(x0, x0 + tw * upi)
                ax.set_ylim(y0 + th * upi, y0)
                ax.set_xticks([])
                ax.set_yticks([])
                for sp in ax.spines.values():
                    sp.set(color="0.7", linestyle=":")
                fig.text(0.5, margin / ph / 2, f"row {r + 1} of {rows}, column {c + 1} of {cols}   -   "
                         "print at 100% (no scaling); trim or overlap at the dotted border",
                         ha="center", va="center", fontsize=8)
                pdf.savefig(fig)
                plt.close(fig)
    return rows, cols


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    src = ap.add_mutually_exclusive_group()
    src.add_argument("--shape", choices=PRESETS, default="blob", help="built-in walls (default: blob)")
    src.add_argument("--walls", metavar="JSON", help='polygon file: {"polygons": [[[x, y], ...], ...]} '
                     "(even-odd fill: nested polygons are obstacles)")
    src.add_argument("--mask", metavar="IMAGE", help="mask image, white = allowed region (units are pixels)")
    ap.add_argument("--mode", choices=["tree", "grow"], default="tree",
                    help="tree: outline of a random branching tree (knobby, always branching; default). "
                    "grow: growing elastic strand (smoother, longer runs)")
    ap.add_argument("--branching", type=float, default=1.0,
                    help="tree mode: 0 = long winding runs, 1 = stubby branches everywhere (default 1)")
    ap.add_argument("--knob", type=float, default=0.6,
                    help="tree mode: how knobby the line is, bulging around every tree point (default 0.6)")
    ap.add_argument("--bulb", type=float, default=0.15,
                    help="tree mode: how swollen the lobe tips are relative to the necks (default 0.15)")
    ap.add_argument("--relax", type=int, default=300, help="tree mode: iterations of elastic relaxation that even out spacing and round the bends (0 = raw outline; default 300)")
    ap.add_argument("--gap", type=float, help="strand spacing, centre to centre (default: size / 22)")
    ap.add_argument("--wall-gap", type=float, help="clearance to walls (default: 0.6 * gap)")
    ap.add_argument("--stiffness", type=float, default=3.0, help="bending stiffness; 0.3 wiggly, 4 fat lobes (default 3)")
    ap.add_argument("--fill", type=float, default=0.8, help="packing density, 0.3..1; lower = looser, less regular gaps (default 0.8)")
    ap.add_argument("--curl", type=float, default=1.5, help="built-in curliness; higher = more lobes and branching, 0 = long smooth runs (default 1.5)")
    ap.add_argument("--curl-length", type=float, default=1.5, help="typical lobe length in gaps (default 1.5)")
    ap.add_argument("--variation", type=float, default=0.4, help="unevenness of spacing and lobe size; 0 = perfectly even, 1 = very irregular (default 0.4)")
    ap.add_argument("--variation-scale", type=float, default=3.0, help="size of the wide/narrow patches, in gaps (default 3)")
    ap.add_argument("--curves", type=int, default=1, help="number of separate curves")
    ap.add_argument("--open", dest="closed", action="store_false", help="grow open strands instead of closed loops")
    ap.add_argument("--start", type=float, nargs=2, action="append", metavar=("X", "Y"),
                    help="seed point for a curve (repeatable; default: random)")
    ap.add_argument("--seed", type=int, default=0, help="random seed")
    ap.add_argument("--iters", type=int, default=8000, help="max iterations (stops early once jammed)")
    ap.add_argument("--line-width", type=float, help="stroke width (default: gap * 0.3)")
    ap.add_argument("--outline", action="store_true", help="draw the two edges of the band instead of a "
                    "solid stroke (for tracing or cutting)")
    ap.add_argument("--stencil", action="store_true", help="cut-ready output: the line as closed shapes with "
                    "uncut bridges across it, so the middle of the stencil stays attached")
    ap.add_argument("--bridges", type=int, default=6, help="stencil: number of bridges per loop, evenly "
                    "spaced along the line (default 6; 1 is the bare minimum)")
    ap.add_argument("--bridge-width", type=float, help="stencil: width of each bridge (default: 0.5 line widths)")
    ap.add_argument("--real-width", metavar="SIZE", help="physical width of the walls, e.g. 24in or 60cm: the SVG "
                    "is written at true size, cropped exactly to the walls")
    ap.add_argument("--tile-pdf", metavar="PDF", help="also write a full-size paper template split across pages "
                    "(needs --real-width)")
    ap.add_argument("--paper", choices=["letter", "a4"], default="letter", help="page size for --tile-pdf")
    ap.add_argument("--color", default="#5b3a9e")
    ap.add_argument("--wall-color", default="#999999", help='"none" to hide the walls')
    ap.add_argument("--background", default="#f1efe6", help='"none" for transparent')
    ap.add_argument("--out", default="meander.svg", help="output SVG")
    ap.add_argument("--png", help="also write a PNG preview (needs matplotlib)")
    ap.add_argument("--json", help="also dump the curve points as JSON")
    a = ap.parse_args()

    if a.mask:
        walls = Walls.from_mask(a.mask)
    elif a.walls:
        with open(a.walls) as f:
            data = json.load(f)
        walls = Walls.from_polygons(data["polygons"] if isinstance(data, dict) else data)
    else:
        walls = Walls.from_polygons(preset(a.shape))

    gap = a.gap or float(walls.size.max()) / 22
    if a.mode == "tree":
        a.closed = True
        chains = tree_loops(walls, gap, branching=a.branching, bulb=a.bulb, knob=a.knob, variation=a.variation,
                            wall_gap=a.wall_gap, seed=a.seed)
        if a.relax:
            chains = grow(walls, gap, closed=True, stiffness=a.stiffness, curl=0.0, variation=0.3 * a.variation,
                          wall_gap=a.wall_gap, max_iters=a.relax, seed=a.seed, init=chains, growth=False,
                          verbose=False)
    else:
        chains = grow(walls, gap, curves=a.curves, closed=a.closed, stiffness=a.stiffness, fill=a.fill,
                      curl=a.curl, curl_length=a.curl_length, variation=a.variation,
                      variation_scale=a.variation_scale, wall_gap=a.wall_gap, max_iters=a.iters,
                      seed=a.seed, seed_points=a.start)
    style = (a.line_width or gap * 0.3, a.color, a.wall_color, a.background)
    stencil = (max(a.bridges, 1), a.bridge_width or 0.5 * style[0]) if a.stencil else None
    real = None
    if a.real_width:
        import re
        m = re.fullmatch(r"([0-9.]+)\s*(in|cm|mm)", a.real_width)
        if not m:
            ap.error("--real-width looks like 24in, 60cm or 600mm")
        real = (float(m[1]), m[2])
    write_svg(a.out, walls, chains, a.closed, *style, a.outline, stencil, real)
    if a.tile_pdf:
        if not real:
            ap.error("--tile-pdf needs --real-width")
        inches = real[0] / {"in": 1, "cm": 2.54, "mm": 25.4}[real[1]]
        rows, cols = write_tiled_pdf(a.tile_pdf, walls, chains, a.closed, style[0], inches, a.paper)
        print(f"wrote {a.tile_pdf} ({rows} x {cols} pages)")
    print("wrote", a.out)
    if a.png:
        write_png(a.png, walls, chains, a.closed, *style, a.outline, stencil)
        print("wrote", a.png)
    if a.json:
        with open(a.json, "w") as f:
            json.dump({"closed": a.closed, "curves": [np.round(c, 3).tolist() for c in chains]}, f)
        print("wrote", a.json)


if __name__ == "__main__":
    main()
