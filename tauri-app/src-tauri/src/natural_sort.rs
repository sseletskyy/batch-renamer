use std::cmp::Ordering;

/// Port of naturalSort.ts: numeric-aware, case-insensitive comparison.
pub fn natural_cmp(a: &str, b: &str) -> Ordering {
    let mut ai = a.chars().peekable();
    let mut bi = b.chars().peekable();
    loop {
        match (ai.peek().copied(), bi.peek().copied()) {
            (None, None) => return Ordering::Equal,
            (None, Some(_)) => return Ordering::Less,
            (Some(_), None) => return Ordering::Greater,
            (Some(ca), Some(cb)) => {
                if ca.is_ascii_digit() && cb.is_ascii_digit() {
                    let na = take_number(&mut ai);
                    let nb = take_number(&mut bi);
                    match na.cmp(&nb) {
                        Ordering::Equal => continue,
                        other => return other,
                    }
                } else {
                    match ca.to_ascii_lowercase().cmp(&cb.to_ascii_lowercase()) {
                        Ordering::Equal => {
                            ai.next();
                            bi.next();
                        }
                        other => return other,
                    }
                }
            }
        }
    }
}

fn take_number(iter: &mut std::iter::Peekable<std::str::Chars>) -> u64 {
    let mut n: u64 = 0;
    while let Some(&c) = iter.peek() {
        if !c.is_ascii_digit() {
            break;
        }
        n = n * 10 + c.to_digit(10).unwrap() as u64;
        iter.next();
    }
    n
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sorts_numeric_suffixes_numerically_not_lexicographically() {
        let mut files = vec!["file10", "file2", "file1"];
        files.sort_by(|a, b| natural_cmp(a, b));
        assert_eq!(files, vec!["file1", "file2", "file10"]);
    }

    #[test]
    fn sorts_case_insensitively() {
        let mut files = vec!["banana", "Apple", "cherry"];
        files.sort_by(|a, b| natural_cmp(a, b));
        assert_eq!(files, vec!["Apple", "banana", "cherry"]);
    }
}
