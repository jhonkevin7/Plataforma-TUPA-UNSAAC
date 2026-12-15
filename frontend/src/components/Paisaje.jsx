// Ilustración decorativa inspirada en los patios porticados del Cusco.
export default function Paisaje() {
  return (
    <svg className="paisaje" aria-hidden="true" viewBox="0 0 760 360" fill="none">
      <defs>
        <linearGradient id="cerro" x2="0" y2="1">
          <stop stopColor="#d88262"/><stop offset="1" stopColor="#922c38"/>
        </linearGradient>
        <linearGradient id="cielo" x2="0.9" y2=".25">
          <stop stopColor="#852039" stopOpacity="0"/><stop offset="1" stopColor="#c65748"/>
        </linearGradient>
        <g id="arco">
          <path d="M0 78V0H51V78H46V37a20.5 20.5 0 0 0-41 0V78Z" fill="#eeaf79"/>
          <path d="M3 37a22.5 22.5 0 0 1 45 0M25 8v9M7 15l4 5M43 15l-4 5" stroke="#ad5040" strokeWidth="1.5"/>
          <path d="M-7 34H7v5H-7zM-7 72H7v6H-7z" fill="#ffd599"/>
          <path d="M-4 39h5v33h-5z" fill="#ffc889"/>
        </g>
        <g id="galeria">
          <path fill="#5c1428" d="M0 0h510v78H0z"/>
          {Array.from({length:10}, (_,i) => <use key={i} href="#arco" x={51*i}/>)}
          <path d="M-8 0h525v6H-8z" fill="#ffd095"/>
          <path d="M-8 6h525v4H-8z" fill="#a64034"/>
        </g>
        <g id="cipres">
          <path d="M0 0v-50" stroke="#461326" strokeWidth="4"/>
          <path d="M0-15Q-23-15 0-111Q23-15 0-15" fill="#51192c"/>
          <path d="M0-15Q-23-15 0-111Q-7-40 0-15" fill="#80303a"/>
        </g>
      </defs>
      <path fill="url(#cielo)" d="M0 0h760v360H0z"/>
      <circle cx="477" cy="149" r="115" stroke="#ffdc9b" opacity=".32"/>
      <circle cx="477" cy="149" r="96" fill="#ffce84"/>
      <path d="M162 113h98q9-15 24-8q20-29 42-3h47m152-35h40q12-15 22-9q20-23 41-1h65" stroke="#ffca8b" opacity=".6" strokeLinecap="round"/>
      <path d="M0 227 143 159l42 8 72-47 25 6 69-36 36 31 40 15 67 45 57-47 29-4 63-45 117 54v221H0" fill="url(#cerro)"/>
      <path d="m279 167 72-77-16 38 10-4-30 39 46-26 10 8 16-24 40 15 67 45-92-23-49 22Z" fill="#af4840"/>
      <path d="M0 254 225 154l45 16 55-8 72 34 90-25 106-57 65 24 102-53v275H0" fill="#9e3940"/>
      {Array.from({length:40},(_,i) => <path key={i} transform={`translate(${164+i*14} ${210+Math.sin(i*4)*9-Math.max(i-20,0)*3})`} d="M0 0v-8l6-4 9 4v8" fill={i%3 ? '#c15a47' : '#df835d'}/>)}
      <path d="M145 246 300 218l170 9 290-68v201H145" fill="#702033"/>
      <g transform="translate(467 83)">
        <path d="M26-37v25m-7-18h14" stroke="#622034" strokeWidth="3"/>
        <path d="M3 13Q4-8 26-16Q48-8 49 13" fill="#7b2832"/>
        <path d="M25-15Q12-6 12 13H4Q5-7 25-15" fill="#c45b44"/>
        <path d="M0 12h52v109H0z" fill="#f3b577"/>
        <path d="M38 12h14v109H38z" fill="#aa463a"/>
        <path d="M-4 10h60v6H-4zm0 42h60v6H-4z" fill="#ffcf8e"/>
        <path d="M11 47V30a8 8 0 0 1 16 0v17Zm30 0V30q4-14 8 0v17Z" fill="#702033"/>
        <circle cx="19" cy="78" r="12" fill="#ffe0a0" stroke="#ad5040" strokeWidth="3"/>
        <path d="M19 69v9l6 3" stroke="#772533" strokeWidth="2"/>
      </g>
      <g transform="translate(215 222) scale(.76 .82)">
        <path fill="#b64a38" d="M-12 0 12-25h480L520 0Z"/>
        <use href="#galeria"/><use href="#galeria" y="78"/>
      </g>
      <g transform="matrix(1 -.31 0 1.14 551 180)">
        <path d="M-12 0 5-23h230V0" fill="#96302e"/>
        <use href="#galeria"/><use href="#galeria" y="78"/>
      </g>
      <path fill="#591429" d="M195 350h356l209-63v73H195"/>
      <path d="M350 354h202l208-61m-350 67h144l206-58" stroke="#c37556" strokeWidth="2"/>
      <use href="#cipres" transform="translate(285 350) scale(1.65)"/>
      <use href="#cipres" transform="translate(311 350) scale(1.1)"/>
      <use href="#cipres" transform="translate(564 351) scale(1.15)"/>
      <use href="#cipres" transform="translate(723 326) scale(1.9)"/>
      <path d="M0 360v-33l124 2q20-28 45-8 33-51 70-12 37-16 56 19 28-20 55 7 17-7 37 25m240 0q17-39 41-29 9-23 29-19 12-33 63-34v82" fill="#4a1127"/>
      <path d="M369 55q9-3 15 6 2-10 12-12m-58 18q6-2 10 4 1-7 8-8m54-34q6-2 10 4 1-7 8-8" stroke="#ffcd91" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  );
}
