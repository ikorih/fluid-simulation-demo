/**
 * Pingpong utility function
 * Oscillates value between 0 and len
 */
export function pingpong(t, len) {
  return len - Math.abs((t % (len * 2)) - len);
}
