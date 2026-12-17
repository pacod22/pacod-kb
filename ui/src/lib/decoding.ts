/** Text from a file's bytes in one of Unicode's encodings, strictly: bytes that are not throw. */
const UTF8 = new TextDecoder('utf-8', { fatal: true });
const UTF16 = new TextDecoder('utf-16le', { fatal: true });

/** UTF-8; a byte order mark first is left out. */
export function utf8(data: Uint8Array): string {
	return UTF8.decode(data);
}

/** UTF-16, little-endian or (`big`) big-endian; a byte order mark first is left out. */
export function utf16(data: Uint8Array, big = false): string {
	return UTF16.decode(big ? swapped(data) : data);
}

/** Each two bytes swapped (a byte left over stays, to be refused). */
function swapped(data: Uint8Array): Uint8Array {
	const out = data.slice();
	for (let n = 0; n + 1 < data.length; n += 2) [out[n], out[n + 1]] = [data[n + 1], data[n]];
	return out;
}
