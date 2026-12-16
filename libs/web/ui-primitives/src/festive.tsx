const BULBS = Array.from({ length: 24 }, (_, index) => index);
const FLAKES = Array.from({ length: 28 }, (_, index) => index);

/** Decorative string of Christmas lights. */
export const StringLights = () => (
  <div className="lights" aria-hidden="true">
    {BULBS.map((bulb) => (
      <i key={bulb} />
    ))}
  </div>
);

/** Decorative snow. Positions are derived from the index so server and browser render the same. */
export const Snowfall = () => (
  <div className="snow" aria-hidden="true">
    {FLAKES.map((flake) => (
      <i
        key={flake}
        style={{
          left: `${(flake * 37) % 100}%`,
          width: 2 + (flake % 4),
          height: 2 + (flake % 4),
          animationDuration: `${11 + ((flake * 7) % 12)}s`,
          animationDelay: `-${(flake * 5) % 23}s`,
        }}
      />
    ))}
  </div>
);
