//! Geometry engine for the Xiding dot editor (西顶 · 点阵).
//!
//! The mark is 32 marks on 8 rows of 4: a mark is one circle, or a pair of two overlapping circles
//! (`half` is half the distance between their centres). Every value is in source units (u): the
//! mark's ink is 1356 u tall. A mark at index `i` sits on row `i / 4`, column `i % 4`; its mirror
//! partner is the same row's column `3 - i % 4`. Rows A, B, G, H share one set of columns and rows
//! C to F another.
//!
//! The engine measures a state against a reference (the designer's vector, or the system's points)
//! and aligns it: mirror symmetry about an axis, one height per row, one x per column, equal row and column gaps by
//! group (the top and bottom rows and the outermost columns kept), rows and columns moved to given levels, x scaled
//! about the axis, a snap step.
//! The TypeScript twin in `src/dots/geometry.ts` gives the same answers where WebAssembly is refused;
//! `tests/dots.test.ts` checks the two agree.
//!
//! The WebAssembly interface needs no allocator and no bindings: the page writes the state into
//! `STATE` and the reference into `REFERENCE`, calls an operation, and reads `STATE` or `OUTPUT`.

/// Values per mark: x, y, r, half, alive (1 or 0).
pub const STRIDE: usize = 5;
/// Marks on a row.
pub const COLS: usize = 4;
/// The most marks the buffers hold.
pub const MAX_MARKS: usize = 64;
/// Fixed metrics before the per-mark deviations.
pub const HEAD: usize = 18;
/// Per-mark deviations: dx, dy, dr.
pub const PER_MARK: usize = 3;

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Mark {
    pub x: f64,
    pub y: f64,
    pub r: f64,
    pub half: f64,
    pub alive: bool,
}

impl Mark {
    /// The centres of its circles: one, or two for a pair.
    pub fn circles(&self) -> ([f64; 2], Option<[f64; 2]>) {
        if self.half > 0.0 {
            ([self.x - self.half, self.y], Some([self.x + self.half, self.y]))
        } else {
            ([self.x, self.y], None)
        }
    }
}

pub fn read(buf: &[f64], n: usize) -> Vec<Mark> {
    (0..n)
        .map(|i| {
            let b = &buf[i * STRIDE..i * STRIDE + STRIDE];
            Mark { x: b[0], y: b[1], r: b[2], half: b[3], alive: b[4] != 0.0 }
        })
        .collect()
}

pub fn write(buf: &mut [f64], marks: &[Mark]) {
    for (i, m) in marks.iter().enumerate() {
        let b = &mut buf[i * STRIDE..i * STRIDE + STRIDE];
        b[0] = m.x;
        b[1] = m.y;
        b[2] = m.r;
        b[3] = m.half;
        b[4] = if m.alive { 1.0 } else { 0.0 };
    }
}

pub fn row_of(i: usize) -> usize {
    i / COLS
}
pub fn partner(i: usize) -> usize {
    row_of(i) * COLS + (COLS - 1 - i % COLS)
}
/// 0 for the outer rows (A, B, G, H), 1 for the middle rows (C to F).
pub fn group_of(row: usize) -> usize {
    if (2..=5).contains(&row) { 1 } else { 0 }
}

/// Move every mirror pair to sit symmetrically about `axis`, each half keeping its distance, with
/// one height, one radius and one pair spacing. A pair with a deleted side is left as it is.
pub fn symmetrize(marks: &mut [Mark], axis: f64) {
    for i in 0..marks.len() {
        let p = partner(i);
        if p <= i || p >= marks.len() || !marks[i].alive || !marks[p].alive {
            continue;
        }
        let (a, b) = (marks[i], marks[p]);
        let d = (b.x - a.x) / 2.0;
        let y = (a.y + b.y) / 2.0;
        let r = (a.r + b.r) / 2.0;
        let half = (a.half + b.half) / 2.0;
        marks[i] = Mark { x: axis - d, y, r, half, alive: true };
        marks[p] = Mark { x: axis + d, y, r, half, alive: true };
    }
}

/// Give every row one height: the mean of its marks.
pub fn align_rows(marks: &mut [Mark]) {
    let rows = marks.len().div_ceil(COLS);
    for row in 0..rows {
        let idx: Vec<usize> = (row * COLS..(row * COLS + COLS).min(marks.len())).filter(|&i| marks[i].alive).collect();
        if idx.is_empty() {
            continue;
        }
        let y = idx.iter().map(|&i| marks[i].y).sum::<f64>() / idx.len() as f64;
        for i in idx {
            marks[i].y = y;
        }
    }
}

/// The height of each row: the mean of its marks that are drawn, or of all its marks where none is.
pub fn row_levels(marks: &[Mark]) -> Vec<f64> {
    let rows = marks.len().div_ceil(COLS);
    (0..rows)
        .map(|row| {
            let all: Vec<&Mark> = marks[row * COLS..(row * COLS + COLS).min(marks.len())].iter().collect();
            let live: Vec<&&Mark> = all.iter().filter(|m| m.alive).collect();
            if live.is_empty() {
                all.iter().map(|m| m.y).sum::<f64>() / all.len() as f64
            } else {
                live.iter().map(|m| m.y).sum::<f64>() / live.len() as f64
            }
        })
        .collect()
}

/// How far each level moves so that the gaps of each group are equal, the first and last levels staying.
///
/// `groups[k]` names the group of the gap between level `k` and level `k + 1` (0: no group). Each group's gaps take
/// the group's mean; the gaps in no group share what is left in their own proportions (if every gap is in a group,
/// the targets are scaled to the whole span).
pub fn equalize_moves(levels: &[f64], groups: &[u32]) -> Vec<f64> {
    let mut moved = vec![0.0; levels.len()];
    if levels.len() < 2 {
        return moved;
    }
    let n = levels.len() - 1;
    let gaps: Vec<f64> = (0..n).map(|k| levels[k + 1] - levels[k]).collect();
    let group = |k: usize| groups.get(k).copied().unwrap_or(0);
    let mut target = gaps.clone();
    for k in 0..n {
        let g = group(k);
        if g == 0 {
            continue;
        }
        let members: Vec<usize> = (0..n).filter(|&j| group(j) == g).collect();
        target[k] = members.iter().map(|&j| gaps[j]).sum::<f64>() / members.len() as f64;
    }
    let total = levels[n] - levels[0];
    let fixed: f64 = (0..n).filter(|&k| group(k) != 0).map(|k| target[k]).sum();
    let free: f64 = (0..n).filter(|&k| group(k) == 0).map(|k| gaps[k]).sum();
    if (0..n).any(|k| group(k) == 0) && free.abs() > 1e-12 {
        let scale = (total - fixed) / free;
        for (k, t) in target.iter_mut().enumerate() {
            if group(k) == 0 {
                *t = gaps[k] * scale;
            }
        }
    } else if fixed.abs() > 1e-12 {
        let scale = total / fixed;
        for t in target.iter_mut() {
            *t *= scale;
        }
    }
    let mut level = levels[0];
    for k in 0..n {
        level += target[k];
        moved[k + 1] = level - levels[k + 1];
    }
    moved
}

/// Make the row gaps of each group equal (`groups[k]` for the gap between rows `k` and `k + 1`), keeping the top
/// and bottom rows. Every mark of a row moves with its row, so the offsets within a row are kept.
pub fn equalize_rows(marks: &mut [Mark], groups: &[u32]) {
    let moved = equalize_moves(&row_levels(marks), groups);
    for (i, m) in marks.iter_mut().enumerate() {
        m.y += moved[i / COLS];
    }
}

/// The x of each column of a set of rows (0: the outer rows A, B, G, H; 1: the middle rows C to F): the mean of
/// its marks that are drawn, or of all its marks where none is.
pub fn column_levels(marks: &[Mark], set: usize) -> Vec<f64> {
    (0..COLS)
        .map(|col| {
            let all: Vec<&Mark> = (0..marks.len()).filter(|&i| i % COLS == col && group_of(row_of(i)) == set).map(|i| &marks[i]).collect();
            let live: Vec<&&Mark> = all.iter().filter(|m| m.alive).collect();
            if live.is_empty() {
                all.iter().map(|m| m.x).sum::<f64>() / all.len().max(1) as f64
            } else {
                live.iter().map(|m| m.x).sum::<f64>() / live.len() as f64
            }
        })
        .collect()
}

/// Make the column gaps of each group equal, keeping each set's outermost columns. `groups[set * 3 + k]` names the
/// group of the gap between columns `k` and `k + 1` of the set (0: the outer rows, 1: the middle rows). Every mark
/// of a column moves with its column.
pub fn equalize_columns(marks: &mut [Mark], groups: &[u32]) {
    for set in 0..2 {
        let g: Vec<u32> = (0..COLS - 1).map(|k| groups.get(set * (COLS - 1) + k).copied().unwrap_or(0)).collect();
        if g.iter().all(|&v| v == 0) {
            continue;
        }
        let moved = equalize_moves(&column_levels(marks, set), &g);
        for (i, m) in marks.iter_mut().enumerate() {
            if group_of(row_of(i)) == set {
                m.x += moved[i % COLS];
            }
        }
    }
}

/// Move each row to a level: every mark of row `k` moves by `levels[k]` minus the row's present level.
pub fn move_rows(marks: &mut [Mark], levels: &[f64]) {
    let now = row_levels(marks);
    for (i, m) in marks.iter_mut().enumerate() {
        if let (Some(to), Some(at)) = (levels.get(i / COLS), now.get(i / COLS)) {
            m.y += to - at;
        }
    }
}

/// Move each column of a set of rows (0: outer, 1: middle) to an x: every mark of column `c` in the set moves by
/// `xs[c]` minus the column's present x.
pub fn move_columns(marks: &mut [Mark], set: usize, xs: &[f64]) {
    let now = column_levels(marks, set);
    for (i, m) in marks.iter_mut().enumerate() {
        if group_of(row_of(i)) != set {
            continue;
        }
        if let (Some(to), Some(at)) = (xs.get(i % COLS), now.get(i % COLS)) {
            m.x += to - at;
        }
    }
}

/// Scale every centre's distance from the axis by `k`; sizes and pair spacing stay.
pub fn scale_x(marks: &mut [Mark], axis: f64, k: f64) {
    for m in marks.iter_mut() {
        m.x = axis + (m.x - axis) * k;
    }
}

/// Give every column of the outer rows one x, and every column of the middle rows one x.
pub fn align_columns(marks: &mut [Mark]) {
    for group in 0..2 {
        for col in 0..COLS {
            let idx: Vec<usize> = (0..marks.len())
                .filter(|&i| i % COLS == col && group_of(row_of(i)) == group && marks[i].alive)
                .collect();
            if idx.is_empty() {
                continue;
            }
            let x = idx.iter().map(|&i| marks[i].x).sum::<f64>() / idx.len() as f64;
            for i in idx {
                marks[i].x = x;
            }
        }
    }
}

/// Round every centre to a multiple of `step`, and every radius and pair half-distance to half a step.
pub fn snap(marks: &mut [Mark], step: f64) {
    if !(step > 0.0) {
        return;
    }
    let half_step = step / 2.0;
    for m in marks.iter_mut() {
        m.x = (m.x / step).round() * step;
        m.y = (m.y / step).round() * step;
        m.r = (m.r / half_step).round() * half_step;
        m.half = (m.half / half_step).round() * half_step;
    }
}

/// What the page shows: symmetry, alignment, distance from the reference, the ink box, the
/// narrowest gap. Laid out as `OUTPUT`: see `metrics_into`.
#[derive(Clone, Debug, PartialEq)]
pub struct Metrics {
    pub sym_x: f64,
    pub sym_y: f64,
    pub sym_size: f64,
    pub row_spread: f64,
    pub col_spread: f64,
    pub ref_rms: f64,
    pub ref_max: f64,
    pub ref_max_index: f64,
    pub ink: [f64; 4],
    pub min_gap: f64,
    pub gap_a: f64,
    pub gap_b: f64,
    pub alive: f64,
    pub circles: f64,
    pub axis_offset: f64,
    /// Per mark: dx, dy, dr against the reference mark.
    pub deviations: Vec<[f64; 3]>,
}

pub fn metrics(marks: &[Mark], reference: &[Mark], axis: f64) -> Metrics {
    let n = marks.len();
    let (mut sym_x, mut sym_y, mut sym_size) = (0.0f64, 0.0f64, 0.0f64);
    for i in 0..n {
        let p = partner(i);
        if p <= i || p >= n || !marks[i].alive || !marks[p].alive {
            continue;
        }
        let (a, b) = (marks[i], marks[p]);
        sym_x = sym_x.max(((a.x + b.x) / 2.0 - axis).abs());
        sym_y = sym_y.max((a.y - b.y).abs());
        sym_size = sym_size.max((a.r - b.r).abs()).max((a.half - b.half).abs());
    }

    let mut row_spread = 0.0f64;
    for row in 0..n.div_ceil(COLS) {
        let ys: Vec<f64> = (row * COLS..(row * COLS + COLS).min(n)).filter(|&i| marks[i].alive).map(|i| marks[i].y).collect();
        if let (Some(lo), Some(hi)) = (ys.iter().cloned().reduce(f64::min), ys.iter().cloned().reduce(f64::max)) {
            row_spread = row_spread.max(hi - lo);
        }
    }
    let mut col_spread = 0.0f64;
    for group in 0..2 {
        for col in 0..COLS {
            let xs: Vec<f64> = (0..n)
                .filter(|&i| i % COLS == col && group_of(row_of(i)) == group && marks[i].alive)
                .map(|i| marks[i].x)
                .collect();
            if let (Some(lo), Some(hi)) = (xs.iter().cloned().reduce(f64::min), xs.iter().cloned().reduce(f64::max)) {
                col_spread = col_spread.max(hi - lo);
            }
        }
    }

    let (mut sum2, mut count, mut ref_max, mut ref_max_index) = (0.0f64, 0usize, 0.0f64, -1.0f64);
    let mut deviations = vec![[0.0f64; 3]; n];
    for i in 0..n {
        let (m, Some(r)) = (marks[i], reference.get(i)) else { continue };
        if !m.alive {
            continue;
        }
        deviations[i] = [m.x - r.x, m.y - r.y, m.r - r.r];
        let (m1, m2) = m.circles();
        let (r1, r2) = r.circles();
        let mut errs = vec![((m1[0] - r1[0]).powi(2) + (m1[1] - r1[1]).powi(2)).sqrt()];
        if let (Some(a), Some(b)) = (m2, r2) {
            errs.push(((a[0] - b[0]).powi(2) + (a[1] - b[1]).powi(2)).sqrt());
        }
        for e in errs {
            sum2 += e * e;
            count += 1;
            if e > ref_max {
                ref_max = e;
                ref_max_index = i as f64;
            }
        }
    }
    let ref_rms = if count > 0 { (sum2 / count as f64).sqrt() } else { 0.0 };

    let mut ink = [f64::INFINITY, f64::INFINITY, f64::NEG_INFINITY, f64::NEG_INFINITY];
    let mut circles: Vec<(usize, f64, f64, f64)> = Vec::new();
    for (i, m) in marks.iter().enumerate() {
        if !m.alive {
            continue;
        }
        let (a, b) = m.circles();
        for c in [Some(a), b].into_iter().flatten() {
            ink[0] = ink[0].min(c[0] - m.r);
            ink[1] = ink[1].min(c[1] - m.r);
            ink[2] = ink[2].max(c[0] + m.r);
            ink[3] = ink[3].max(c[1] + m.r);
            circles.push((i, c[0], c[1], m.r));
        }
    }
    if circles.is_empty() {
        ink = [0.0; 4];
    }
    let (mut min_gap, mut gap_a, mut gap_b) = (f64::INFINITY, -1.0f64, -1.0f64);
    for a in 0..circles.len() {
        for b in a + 1..circles.len() {
            let (ia, xa, ya, ra) = circles[a];
            let (ib, xb, yb, rb) = circles[b];
            if ia == ib {
                continue;
            }
            let gap = ((xa - xb).powi(2) + (ya - yb).powi(2)).sqrt() - ra - rb;
            if gap < min_gap {
                min_gap = gap;
                gap_a = ia as f64;
                gap_b = ib as f64;
            }
        }
    }
    if !min_gap.is_finite() {
        min_gap = 0.0;
    }

    Metrics {
        sym_x,
        sym_y,
        sym_size,
        row_spread,
        col_spread,
        ref_rms,
        ref_max,
        ref_max_index,
        ink,
        min_gap,
        gap_a,
        gap_b,
        alive: marks.iter().filter(|m| m.alive).count() as f64,
        circles: circles.len() as f64,
        axis_offset: if circles.is_empty() { 0.0 } else { (ink[0] + ink[2]) / 2.0 - axis },
        deviations,
    }
}

/// `OUTPUT`: [sym_x, sym_y, sym_size, row_spread, col_spread, ref_rms, ref_max, ref_max_index,
/// ink left, top, right, bottom, min_gap, gap_a, gap_b, alive, circles, axis_offset,
/// then dx, dy, dr for each mark].
pub fn metrics_into(m: &Metrics, out: &mut [f64]) -> usize {
    let head = [
        m.sym_x, m.sym_y, m.sym_size, m.row_spread, m.col_spread, m.ref_rms, m.ref_max, m.ref_max_index,
        m.ink[0], m.ink[1], m.ink[2], m.ink[3], m.min_gap, m.gap_a, m.gap_b, m.alive, m.circles, m.axis_offset,
    ];
    out[..HEAD].copy_from_slice(&head);
    for (i, d) in m.deviations.iter().enumerate() {
        out[HEAD + i * PER_MARK..HEAD + i * PER_MARK + PER_MARK].copy_from_slice(d);
    }
    HEAD + m.deviations.len() * PER_MARK
}

// ---------------- WebAssembly interface ----------------

static mut STATE: [f64; MAX_MARKS * STRIDE] = [0.0; MAX_MARKS * STRIDE];
static mut REFERENCE: [f64; MAX_MARKS * STRIDE] = [0.0; MAX_MARKS * STRIDE];
static mut OUTPUT: [f64; HEAD + MAX_MARKS * PER_MARK] = [0.0; HEAD + MAX_MARKS * PER_MARK];

#[allow(static_mut_refs)]
fn with_state<T>(n: usize, f: impl FnOnce(&mut Vec<Mark>) -> T) -> T {
    let n = n.min(MAX_MARKS);
    // SAFETY: WebAssembly runs this module on one thread; nothing else holds these buffers.
    unsafe {
        let mut marks = read(&STATE, n);
        let out = f(&mut marks);
        write(&mut STATE, &marks);
        out
    }
}

#[no_mangle]
pub extern "C" fn state_ptr() -> *mut f64 {
    core::ptr::addr_of_mut!(STATE) as *mut f64
}
#[no_mangle]
pub extern "C" fn reference_ptr() -> *mut f64 {
    core::ptr::addr_of_mut!(REFERENCE) as *mut f64
}
#[no_mangle]
pub extern "C" fn output_ptr() -> *mut f64 {
    core::ptr::addr_of_mut!(OUTPUT) as *mut f64
}
#[no_mangle]
pub extern "C" fn max_marks() -> u32 {
    MAX_MARKS as u32
}
#[no_mangle]
pub extern "C" fn op_symmetrize(n: u32, axis: f64) {
    with_state(n as usize, |m| symmetrize(m, axis));
}
#[no_mangle]
pub extern "C" fn op_align_rows(n: u32) {
    with_state(n as usize, |m| align_rows(m));
}
#[no_mangle]
pub extern "C" fn op_align_columns(n: u32) {
    with_state(n as usize, |m| align_columns(m));
}
/// The row groups for `op_equalize_rows`, one value per gap, written by the page.
static mut ROW_GROUPS: [f64; MAX_MARKS] = [0.0; MAX_MARKS];
#[no_mangle]
pub extern "C" fn row_groups_ptr() -> *mut f64 {
    core::ptr::addr_of_mut!(ROW_GROUPS) as *mut f64
}
#[no_mangle]
pub extern "C" fn op_equalize_rows(n: u32, gaps: u32) {
    // SAFETY: one thread; the page wrote `gaps` values into ROW_GROUPS before the call.
    #[allow(static_mut_refs)]
    let groups: Vec<u32> = unsafe { ROW_GROUPS[..(gaps as usize).min(MAX_MARKS)].iter().map(|&g| g.max(0.0) as u32).collect() };
    with_state(n as usize, |m| equalize_rows(m, &groups));
}
#[no_mangle]
pub extern "C" fn op_equalize_columns(n: u32, gaps: u32) {
    // SAFETY: one thread; the page wrote `gaps` values into ROW_GROUPS (the groups buffer) before the call.
    #[allow(static_mut_refs)]
    let groups: Vec<u32> = unsafe { ROW_GROUPS[..(gaps as usize).min(MAX_MARKS)].iter().map(|&g| g.max(0.0) as u32).collect() };
    with_state(n as usize, |m| equalize_columns(m, &groups));
}
#[allow(static_mut_refs)]
fn params(len: u32) -> Vec<f64> {
    // SAFETY: one thread; the page wrote `len` values into ROW_GROUPS (the parameter buffer) before the call.
    unsafe { ROW_GROUPS[..(len as usize).min(MAX_MARKS)].to_vec() }
}
#[no_mangle]
pub extern "C" fn op_move_rows(n: u32, len: u32) {
    let levels = params(len);
    with_state(n as usize, |m| move_rows(m, &levels));
}
#[no_mangle]
pub extern "C" fn op_move_columns(n: u32, set: u32, len: u32) {
    let xs = params(len);
    with_state(n as usize, |m| move_columns(m, set as usize, &xs));
}
#[no_mangle]
pub extern "C" fn op_scale_x(n: u32, axis: f64, k: f64) {
    with_state(n as usize, |m| scale_x(m, axis, k));
}
#[no_mangle]
pub extern "C" fn op_snap(n: u32, step: f64) {
    with_state(n as usize, |m| snap(m, step));
}
/// Measure `STATE` against `REFERENCE`; returns how many values were written to `OUTPUT`.
#[no_mangle]
#[allow(static_mut_refs)]
pub extern "C" fn op_metrics(n: u32, axis: f64) -> u32 {
    let n = (n as usize).min(MAX_MARKS);
    // SAFETY: single-threaded, as above.
    unsafe {
        let marks = read(&STATE, n);
        let reference = read(&REFERENCE, n);
        metrics_into(&metrics(&marks, &reference, axis), &mut OUTPUT) as u32
    }
}

// ---------------- snapping, for the combination canvas ----------------

/// One axis of a snap: how far to move, the guide it met, and which edge met it (0 start, 1 centre, 2 end).
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct AxisSnap {
    pub delta: f64,
    pub guide: f64,
    pub edge: u32,
}

/// The nearest of a box's start, centre and end to any guide, within `threshold`. Ties go to the earlier edge,
/// then the earlier guide, so the TypeScript twin gives the same answer.
pub fn snap_axis(start: f64, end: f64, guides: &[f64], threshold: f64) -> Option<AxisSnap> {
    let edges = [start, (start + end) / 2.0, end];
    let mut best: Option<AxisSnap> = None;
    for (e, c) in edges.iter().enumerate() {
        for g in guides {
            let d = g - c;
            if d.abs() > threshold {
                continue;
            }
            if best.map_or(true, |b| d.abs() < b.delta.abs()) {
                best = Some(AxisSnap { delta: d, guide: *g, edge: e as u32 });
            }
        }
    }
    best
}

const GUIDES_LEN: usize = 2048;
static mut GUIDES: [f64; GUIDES_LEN] = [0.0; GUIDES_LEN];
static mut SNAPPED: [f64; 6] = [0.0; 6];

/// Where the page writes: [left, top, right, bottom, x guides…, y guides…].
#[no_mangle]
pub extern "C" fn guides_ptr() -> *mut f64 {
    core::ptr::addr_of_mut!(GUIDES) as *mut f64
}
#[no_mangle]
pub extern "C" fn guides_capacity() -> u32 {
    GUIDES_LEN as u32
}
/// Where the page reads: [dx, dy, guide x, guide y, edge x, edge y].
#[no_mangle]
pub extern "C" fn snapped_ptr() -> *mut f64 {
    core::ptr::addr_of_mut!(SNAPPED) as *mut f64
}
/// Snap the box in `GUIDES` against `nx` x guides and `ny` y guides; bit 1 set if x snapped, bit 2 if y did.
#[no_mangle]
#[allow(static_mut_refs)]
pub extern "C" fn op_snap_box(nx: u32, ny: u32, threshold: f64) -> u32 {
    let (nx, ny) = (nx as usize, ny as usize);
    if 4 + nx + ny > GUIDES_LEN {
        return 0;
    }
    // SAFETY: single-threaded, as above.
    unsafe {
        let g = &GUIDES;
        let (l, t, r, b) = (g[0], g[1], g[2], g[3]);
        let sx = snap_axis(l, r, &g[4..4 + nx], threshold);
        let sy = snap_axis(t, b, &g[4 + nx..4 + nx + ny], threshold);
        SNAPPED = [0.0; 6];
        let mut mask = 0;
        if let Some(a) = sx {
            SNAPPED[0] = a.delta;
            SNAPPED[2] = a.guide;
            SNAPPED[4] = a.edge as f64;
            mask |= 1;
        }
        if let Some(a) = sy {
            SNAPPED[1] = a.delta;
            SNAPPED[3] = a.guide;
            SNAPPED[5] = a.edge as f64;
            mask |= 2;
        }
        mask
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn mark(x: f64, y: f64, half: f64) -> Mark {
        Mark { x, y, r: 26.0, half, alive: true }
    }
    /// The system's extracted points, as the bundle holds them.
    fn extracted() -> Vec<Mark> {
        let outer = |third: f64| [(339.5, 0.0), (503.5, 0.0), (third, 0.0), (861.0, 0.0)];
        let mid = [(204.5, 0.0), (492.5, 20.0), (705.0, 20.5), (996.0, 0.0)];
        let rows: [(f64, [(f64, f64); 4]); 8] = [
            (61.5, outer(695.0)), (317.5, outer(695.0)), (427.5, mid), (594.0, mid),
            (772.0, mid), (940.0, mid), (1115.5, outer(694.5)), (1365.5, outer(695.0)),
        ];
        rows.iter().flat_map(|(y, xs)| xs.iter().map(move |&(x, h)| mark(x, *y, h))).collect()
    }

    #[test]
    fn partners_mirror_within_the_row() {
        assert_eq!(partner(0), 3);
        assert_eq!(partner(9), 10);
        assert_eq!(partner(partner(13)), 13);
        assert_eq!(group_of(1), 0);
        assert_eq!(group_of(4), 1);
    }

    #[test]
    fn the_extracted_mark_measures_as_drawn() {
        let m = extracted();
        let k = metrics(&m, &m, 600.0);
        assert_eq!(k.ref_rms, 0.0);
        assert_eq!(k.alive, 32.0);
        assert_eq!(k.circles, 40.0);
        assert_eq!(k.ink, [178.5, 35.5, 1022.0, 1391.5]);
        // C3 and its partner C2: (492.5 + 705) / 2 = 598.75, so 1.25 u off the axis.
        assert!((k.sym_x - 1.25).abs() < 1e-9);
        assert_eq!(k.sym_size, 0.5);
        assert_eq!(k.row_spread, 0.0);
        assert_eq!(k.col_spread, 0.5);
    }

    #[test]
    fn symmetrize_rows_and_columns_leave_no_error() {
        let mut m = extracted();
        symmetrize(&mut m, 600.0);
        align_rows(&mut m);
        align_columns(&mut m);
        let reference = extracted();
        let k = metrics(&m, &reference, 600.0);
        assert!(k.sym_x < 1e-9 && k.sym_y < 1e-9 && k.sym_size < 1e-9);
        assert!(k.row_spread < 1e-9 && k.col_spread < 1e-9);
        assert!(k.ref_rms > 0.0 && k.ref_max < 2.0, "aligning moves no circle more than 2 u: {}", k.ref_max);
        assert!((k.axis_offset).abs() < 1e-9);
    }

    #[test]
    fn deleted_marks_are_left_out() {
        let mut m = extracted();
        m[0].alive = false;
        m[3].x += 10.0;
        let k = metrics(&m, &extracted(), 600.0);
        assert_eq!(k.alive, 31.0);
        assert_eq!(k.circles, 39.0);
        assert_eq!(k.deviations[0], [0.0, 0.0, 0.0]);
        assert_eq!(k.deviations[3], [10.0, 0.0, 0.0]);
        assert_eq!(k.ref_max_index, 3.0);
        symmetrize(&mut m, 600.0);
        assert_eq!(m[3].x, 871.0, "a pair with a deleted side is not moved");
    }

    #[test]
    fn equalize_rows_makes_a_group_equal_and_keeps_the_ends() {
        let mut m = extracted();
        align_rows(&mut m);
        let before = row_levels(&m);
        // rows 1-2 with 7-8, and 3-4 with 6-7
        let groups = [1, 0, 2, 0, 0, 2, 1];
        equalize_rows(&mut m, &groups);
        let ys = row_levels(&m);
        let gap = |k: usize| ys[k + 1] - ys[k];
        assert!((gap(0) - gap(6)).abs() < 1e-9);
        assert!((gap(2) - gap(5)).abs() < 1e-9);
        assert!((ys[0] - before[0]).abs() < 1e-9 && (ys[7] - before[7]).abs() < 1e-9);
        assert!((gap(0) - (before[1] - before[0] + before[7] - before[6]) / 2.0).abs() < 1e-9);
        // the gaps in no group keep their proportions
        let r = |y: &[f64], a: usize, b: usize| (y[a + 1] - y[a]) / (y[b + 1] - y[b]);
        assert!((r(&ys, 1, 3) - r(&before, 1, 3)).abs() < 1e-9);
    }

    #[test]
    fn equalize_columns_keeps_the_outer_columns() {
        let mut m = extracted();
        align_columns(&mut m);
        let before = column_levels(&m, 0);
        // the outer rows' three gaps made one
        equalize_columns(&mut m, &[1, 1, 1, 0, 0, 0]);
        let xs = column_levels(&m, 0);
        assert!((xs[0] - before[0]).abs() < 1e-9 && (xs[3] - before[3]).abs() < 1e-9);
        assert!((xs[1] - xs[0] - (xs[2] - xs[1])).abs() < 1e-9 && (xs[2] - xs[1] - (xs[3] - xs[2])).abs() < 1e-9);
    }

    #[test]
    fn rows_and_columns_move_to_their_levels_and_x_scales_about_the_axis() {
        let mut m = extracted();
        align_rows(&mut m);
        align_columns(&mut m);
        let to: Vec<f64> = (0..8).map(|k| 100.0 + 150.0 * k as f64).collect();
        move_rows(&mut m, &to);
        let ys = row_levels(&m);
        assert!(ys.iter().zip(&to).all(|(a, b)| (a - b).abs() < 1e-9));
        move_columns(&mut m, 1, &[200.0, 500.0, 700.0, 1000.0]);
        assert!((column_levels(&m, 1)[1] - 500.0).abs() < 1e-9);
        let before = m.clone();
        scale_x(&mut m, 600.0, 0.5);
        assert!(m.iter().zip(&before).all(|(a, b)| (a.x - 600.0 - (b.x - 600.0) * 0.5).abs() < 1e-9 && a.r == b.r && a.half == b.half));
    }

    #[test]
    fn snap_rounds_centres_and_sizes() {
        let mut m = vec![Mark { x: 339.74, y: 61.26, r: 26.3, half: 20.3, alive: true }];
        snap(&mut m, 1.0);
        assert_eq!((m[0].x, m[0].y, m[0].r, m[0].half), (340.0, 61.0, 26.5, 20.5));
        snap(&mut m, 0.0);
        assert_eq!(m[0].x, 340.0);
    }

    #[test]
    fn the_narrowest_gap_is_between_marks() {
        let m = vec![mark(0.0, 0.0, 20.0), mark(100.0, 0.0, 0.0)];
        let k = metrics(&m, &m, 50.0);
        // the pair's right circle at 20, radius 26; the single at 100, radius 26: 80 - 52 = 28
        assert_eq!(k.min_gap, 28.0);
        assert_eq!((k.gap_a, k.gap_b), (0.0, 1.0));
    }

    #[test]
    fn the_buffers_round_trip() {
        let m = extracted();
        let mut buf = vec![0.0; m.len() * STRIDE];
        write(&mut buf, &m);
        assert_eq!(read(&buf, m.len()), m);
        let k = metrics(&m, &m, 600.0);
        let mut out = vec![0.0; HEAD + m.len() * PER_MARK];
        assert_eq!(metrics_into(&k, &mut out), out.len());
        assert_eq!(out[15], 32.0);
    }

    #[test]
    fn snapping_takes_the_nearest_edge_within_the_threshold() {
        // a box 100..200: its centre 150 is 2 from the guide 152, its end 200 is 3 from 203
        let s = snap_axis(100.0, 200.0, &[152.0, 203.0], 5.0).unwrap();
        assert_eq!((s.delta, s.guide, s.edge), (2.0, 152.0, 1));
        assert_eq!(snap_axis(100.0, 200.0, &[300.0], 5.0), None);
        // a tie goes to the earlier edge
        let t = snap_axis(0.0, 10.0, &[-1.0, 11.0], 5.0).unwrap();
        assert_eq!((t.delta, t.edge), (-1.0, 0));
    }
}
