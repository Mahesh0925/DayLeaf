import React from 'react'

// A small, deterministic landscape. Reuse the pine silhouette at different
// depths so even the wide dashboard banner scales without bitmap assets.
function Pines({ start, end, height, gap, color, ground }) {
  const trees = []
  for (let x = start; x < end; x += gap) {
    const scale = (height * (0.55 + 0.45 * Math.sin(x * 7.31) ** 2)) / 100
    trees.push(
      <use
        key={x}
        href="#fir"
        fill={color}
        transform={`translate(${x} ${ground(x)}) scale(${scale})`}
      />,
    )
  }
  return trees
}

export function Brand() {
  return (
    <div className="brand">
      <img src="/leaf.svg" alt="" width="37" height="37" />
      Dayleaf
    </div>
  )
}

export default function Scenery() {
  return (
    <svg className="scene" viewBox="0 0 800 590" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#dbefdf" />
          <stop offset=".5" stopColor="#fff3ce" />
        </linearGradient>
        <linearGradient id="water" x2="0" y2="1">
          <stop stopColor="#cce5ce" />
          <stop offset=".84" stopColor="#6ab7a0" />
        </linearGradient>
        <linearGradient id="sun" x2="0" y2="1">
          <stop stopColor="#ffbd62" />
          <stop offset="1" stopColor="#ffe291" />
        </linearGradient>
        <path
          id="fir"
          d="M0 0h-2v-11l-22 4 8-9-6 1 10-12-9 3 10-13-6 2 10-15-7 2 9-15-5 2 6-12-3 1 5-14-2 1 4-15 5 19-2-2 5 14-3-2 7 13-5-2 8 14-6-2 11 16-7-2 10 13-7-1 10 13-9-2 7 7-22-6V0Z"
        />
        <path id="cloud" d="M0 0q5-9 24-9 15-20 39-8 18-28 52-21 23 5 34 25 35-4 44 13Z" />
        <path id="bird" d="M0 0Q9-2 14 5 17-4 30-7 20-1 14 10 9 3 0 0Z" />
      </defs>
      <path d="M0 0h800v590H0z" fill="url(#sky)" />
      <circle cx="541" cy="176" r="79" fill="url(#sun)" />
      <g fill="#fffdf0" opacity=".88">
        <use href="#cloud" transform="translate(593 148) scale(.92 .72)" />
        <use href="#cloud" transform="translate(19 187) scale(1.13 .93)" />
        <use href="#cloud" transform="translate(374 205) scale(.9 .43)" />
        <path d="M549 158h176l-132 3zm-390 39h164l-115 4z" />
      </g>
      <g fill="#285947">
        <use href="#bird" transform="translate(303 92) rotate(5) scale(.76)" />
        <use href="#bird" transform="translate(347 121) rotate(-5) scale(1.08)" />
        <use href="#bird" transform="translate(384 85) rotate(16) scale(.62)" />
      </g>
      <path
        fill="#b4d4b8"
        d="M0 297 156 216l33 8 101-49 35 13 16-1 72 38 11-3 56 25 134-54 99 39 87-28v182H0Z"
      />
      <path
        fill="#86bfaa"
        d="m0 203 145 73 40-12 58-26 28-2 43-15 38 17 89 55 69-38 24-4 35-20 34 6 79-43 45-20 73-29v229H0Z"
      />
      <path fill="#5fa892" d="M0 188q109 16 225 92t188 43q59-22 138-40t249-91v184H0Z" />
      <path fill="#388b78" d="M0 248Q147 262 263 321l145 30 165-44 227-70v148H0Z" />
      <Pines start={-5} end={350} gap={6} color="#388b78" height={33} ground={(x) => 257 + x * 0.27} />
      <Pines
        start={453}
        end={810}
        gap={5}
        color="#388b78"
        height={30}
        ground={(x) => 355 - (x - 453) * 0.304}
      />
      <path fill="url(#water)" d="M0 345h800v245H0z" />
      <path
        fill="#ffefbf"
        d="M344 345h323l-236 5 154 5-83 4 91 4-118 3-54-3 46-4-80-3 56-3zM415 373h123l-49 4zm38 14h65l-47 4zm-24 18h86l-54 4z"
      />
      <path
        fill="#e2f2d5"
        d="M215 382h157l-48 4zm55 29h139l-36 3zm262 17h100l-56 4zm-98 25h98l-73 3zM273 465h134l-72 3z"
      />
      <path fill="#236f60" d="M0 306q127 4 231 43l148 17-379 5zM800 269 641 343l-78 14 237 1z" />
      <Pines start={0} end={289} color="#236f60" gap={9} height={73} ground={(x) => 300 + x * 0.222} />
      <Pines
        start={597}
        end={812}
        color="#236f60"
        gap={8}
        height={93}
        ground={(x) => 353 - (x - 597) * 0.315}
      />
      <path fill="#145547" d="M0 294q95 38 177 99l142 44-151-1L0 410zm800 58-63 12-86 30-68 10 217 6z" />
      <Pines
        start={-10}
        end={239}
        color="#145547"
        gap={21}
        height={160}
        ground={(x) => 300 + x * 0.56}
      />
      <Pines
        start={638}
        end={820}
        color="#145547"
        gap={19}
        height={174}
        ground={(x) => 402 - (x - 638) * 0.32}
      />
      <path fill="#448a5e" d="M0 431Q210 440 374 511q201-21 426-103v182H0Z" />
      <path fill="#20664b" d="M0 411Q178 424 340 519q250-72 460-72v143H0Z" />
      <g fill="#0b473c">
        <use href="#fir" transform="translate(36 475) scale(3.42)" />
        <use href="#fir" transform="translate(132 486) scale(2.48)" />
        <use href="#fir" transform="translate(209 518) scale(1.52)" />
        <use href="#fir" transform="translate(712 513) scale(2.76)" />
        <use href="#fir" transform="translate(638 490) scale(1.36)" />
        <use href="#fir" transform="translate(787 483) scale(3.67)" />
        <path d="M0 441q116-18 236 67t297 13 267-73v142H0Z" />
      </g>
      <path fill="#08392e" d="M0 502q133-14 278 63t315-15 207-48v88H0Z" />
    </svg>
  )
}
