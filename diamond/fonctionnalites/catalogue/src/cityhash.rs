//! CityHash64 (version 1.0.3, celle du jeu : les versions 1.1 et suivantes donnent d'autres empreintes
//! pour les chemins de 64 octets ou moins), la fonction qui range les chemins dans les archives HashFS du jeu.
//! Réécrit d'après l'algorithme publié par Google sous licence MIT (voir THIRD_PARTY_NOTICES.txt).

const K0: u64 = 0xc3a5_c85c_97cb_3127;
const K1: u64 = 0xb492_b66f_be98_f273;
const K2: u64 = 0x9ae1_6a3b_2f90_404f;
const K3: u64 = 0xc949_d7c7_509e_6557;
const KMUL: u64 = 0x9ddf_ea08_eb38_2d69;

fn lire64(s: &[u8], i: usize) -> u64 {
    u64::from_le_bytes(s[i..i + 8].try_into().unwrap())
}

fn lire32(s: &[u8], i: usize) -> u64 {
    u32::from_le_bytes(s[i..i + 4].try_into().unwrap()) as u64
}

fn melange(v: u64) -> u64 {
    v ^ (v >> 47)
}

fn h16(u: u64, v: u64) -> u64 {
    let mut a = (u ^ v).wrapping_mul(KMUL);
    a ^= a >> 47;
    let mut b = (v ^ a).wrapping_mul(KMUL);
    b ^= b >> 47;
    b.wrapping_mul(KMUL)
}

fn h0_16(s: &[u8]) -> u64 {
    let len = s.len();
    if len > 8 {
        let a = lire64(s, 0);
        let b = lire64(s, len - 8);
        return h16(a, b.wrapping_add(len as u64).rotate_right(len as u32)) ^ b;
    }
    if len >= 4 {
        let a = lire32(s, 0);
        return h16((len as u64).wrapping_add(a << 3), lire32(s, len - 4));
    }
    if len > 0 {
        let (a, b, c) = (s[0] as u32, s[len >> 1] as u32, s[len - 1] as u32);
        let y = a.wrapping_add(b << 8);
        let z = (len as u32).wrapping_add(c << 2);
        return melange((y as u64).wrapping_mul(K2) ^ (z as u64).wrapping_mul(K3)).wrapping_mul(K2);
    }
    K2
}

fn h17_32(s: &[u8]) -> u64 {
    let len = s.len();
    let a = lire64(s, 0).wrapping_mul(K1);
    let b = lire64(s, 8);
    let c = lire64(s, len - 8).wrapping_mul(K2);
    let d = lire64(s, len - 16).wrapping_mul(K0);
    h16(
        a.wrapping_sub(b).rotate_right(43).wrapping_add(c.rotate_right(30)).wrapping_add(d),
        a.wrapping_add((b ^ K3).rotate_right(20)).wrapping_sub(c).wrapping_add(len as u64),
    )
}

fn h33_64(s: &[u8]) -> u64 {
    let len = s.len();
    let mut z = lire64(s, 24);
    let mut a = lire64(s, 0).wrapping_add((len as u64).wrapping_add(lire64(s, len - 16)).wrapping_mul(K0));
    let mut b = a.wrapping_add(z).rotate_right(52);
    let mut c = a.rotate_right(37);
    a = a.wrapping_add(lire64(s, 8));
    c = c.wrapping_add(a.rotate_right(7));
    a = a.wrapping_add(lire64(s, 16));
    let vf = a.wrapping_add(z);
    let vs = b.wrapping_add(a.rotate_right(31)).wrapping_add(c);
    a = lire64(s, 16).wrapping_add(lire64(s, len - 32));
    z = lire64(s, len - 8);
    b = a.wrapping_add(z).rotate_right(52);
    c = a.rotate_right(37);
    a = a.wrapping_add(lire64(s, len - 24));
    c = c.wrapping_add(a.rotate_right(7));
    a = a.wrapping_add(lire64(s, len - 16));
    let wf = a.wrapping_add(z);
    let ws = b.wrapping_add(a.rotate_right(31)).wrapping_add(c);
    let r = melange(vf.wrapping_add(ws).wrapping_mul(K2).wrapping_add(wf.wrapping_add(vs).wrapping_mul(K0)));
    melange(r.wrapping_mul(K0).wrapping_add(vs)).wrapping_mul(K2)
}

fn faible32(w: u64, x: u64, y: u64, z: u64, mut a: u64, mut b: u64) -> (u64, u64) {
    a = a.wrapping_add(w);
    b = b.wrapping_add(a).wrapping_add(z).rotate_right(21);
    let c = a;
    a = a.wrapping_add(x).wrapping_add(y);
    b = b.wrapping_add(a.rotate_right(44));
    (a.wrapping_add(z), b.wrapping_add(c))
}

fn faible32_s(s: &[u8], i: usize, a: u64, b: u64) -> (u64, u64) {
    faible32(lire64(s, i), lire64(s, i + 8), lire64(s, i + 16), lire64(s, i + 24), a, b)
}

/// CityHash64 de `s` (octets du chemin, sans « / » au début).
pub fn city_hash64(s: &[u8]) -> u64 {
    let len = s.len();
    if len <= 16 {
        return h0_16(s);
    }
    if len <= 32 {
        return h17_32(s);
    }
    if len <= 64 {
        return h33_64(s);
    }
    let mut x = lire64(s, len - 40);
    let mut y = lire64(s, len - 16).wrapping_add(lire64(s, len - 56));
    let mut z = h16(lire64(s, len - 48).wrapping_add(len as u64), lire64(s, len - 24));
    let mut v = faible32_s(s, len - 64, len as u64, z);
    let mut w = faible32_s(s, len - 32, y.wrapping_add(K1), x);
    x = x.wrapping_mul(K1).wrapping_add(lire64(s, 0));
    let mut reste = (len - 1) & !63;
    let mut i = 0;
    loop {
        x = x.wrapping_add(y).wrapping_add(v.0).wrapping_add(lire64(s, i + 8)).rotate_right(37).wrapping_mul(K1);
        y = y.wrapping_add(v.1).wrapping_add(lire64(s, i + 48)).rotate_right(42).wrapping_mul(K1);
        x ^= w.1;
        y = y.wrapping_add(v.0).wrapping_add(lire64(s, i + 40));
        z = z.wrapping_add(w.0).rotate_right(33).wrapping_mul(K1);
        v = faible32_s(s, i, v.1.wrapping_mul(K1), x.wrapping_add(w.0));
        w = faible32_s(s, i + 32, z.wrapping_add(w.1), y.wrapping_add(lire64(s, i + 16)));
        std::mem::swap(&mut z, &mut x);
        i += 64;
        reste -= 64;
        if reste == 0 {
            break;
        }
    }
    h16(
        h16(v.0, w.0).wrapping_add(melange(y).wrapping_mul(K1)).wrapping_add(z),
        h16(v.1, w.1).wrapping_add(x),
    )
}
