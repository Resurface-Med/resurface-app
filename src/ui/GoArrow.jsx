/**
 * The arrow on a button.
 *
 * The words are Poppins, and Poppins has no →, so the computer was drawing
 * its own: San Francisco on a Mac, Segoe on Windows. This is the Mac one,
 * drawn, so both show the same arrow.
 */
export default function GoArrow() {
  return (
    <svg className="go-arrow" viewBox="0 0 76 46" fill="none" aria-hidden="true" focusable="false">
      <path
        d="M5 23h42M39 8.5 67 23 39 37.5"
        stroke="currentColor"
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
