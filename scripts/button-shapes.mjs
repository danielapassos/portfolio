// White is solid, transparent areas are holes. Work in 100 × 100 moulds.
// Adjust the paths or combine strokes here, then run npm run render:buttons.
const line = (d, width = 12) => `<path d="${d}" fill="none" stroke="white" stroke-width="${width}"/>`
const fill = (d, round = 2) => `<path d="${d}" fill-rule="evenodd" stroke="white" stroke-width="${round}"/>`
const disk = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`
const ring = (x, y, r, w = 10) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="white" stroke-width="${w}"/>`
const ellipse = (x, y, w, h) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}"/>`
const box = (x, y, w, h, r) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`
const tilt = (degrees, child) => `<g transform="rotate(${degrees},50,50)">${child}</g>`
const repeat = (n, child) => Array.from({ length: n }, (_, i) => tilt(i * 360 / n, child)).join('')

export const moulds = {
  Shortcuts: {
    flower: [146, repeat(4, tilt(45, ellipse(50, 22, 18.5, 21)))],
    code: [225, line('M34 22L9 50 34 78M66 22L91 50 66 78', 15)],
    mail: [28, fill('M15 21H85L54 45Q50 48 46 45Z M8 30L41 54Q50 61 59 54L92 30V70Q92 80 82 80H18Q8 80 8 70Z', 4)],
    pencil: [276, tilt(43, fill('M36 19V15Q36 5 46 5H54Q64 5 64 15V19Z M36 25H64V68H36Z M37 74H63L52 93Q50 96 48 93Z', 3))],
    at: [46, ring(49, 49, 15, 11) + line('M65 32L62 59Q62 76 80 63C97 45 83 12 52 12C23 12 9 35 12 56C14 78 39 96 64 85', 11)],
    heart: [350, fill('M50 88C36 78 8 59 8 36C8 10 38 8 50 28C62 8 92 10 92 36C92 59 64 78 50 88Z', 4)],
    star: [39, fill('M50 10L62 35 90 39 70 59 75 86 50 73 25 86 30 59 10 39 38 35Z', 8)],
    sparkle: [193, fill('M50 7Q55 44 92 50Q55 56 50 93Q44 56 8 50Q44 44 50 7Z', 6)],
    bolt: [61, fill('M59 8L18 54H45L37 92 82 39H54Z', 8)],
    link: [306, line('M55 68L40 83C22 101 -1 78 17 60L32 45M45 32L60 17C78 -1 101 22 83 40L68 55M38 62L62 38', 11)],
    chat: [173, fill('M50 12C74 12 91 25 91 46S73 80 50 80Q40 80 34 77L15 89 20 69Q8 59 9 46C9 25 26 12 50 12Z M23 46a6 6 0 1 0 12 0a6 6 0 1 0 -12 0 M44 46a6 6 0 1 0 12 0a6 6 0 1 0 -12 0 M65 46a6 6 0 1 0 12 0a6 6 0 1 0 -12 0')],
    bookmark: [16, fill('M23 21Q23 10 34 10H66Q77 10 77 21V89L50 71 23 89Z', 5)],
  },
  Controls: {
    home: [239, fill('M9 44L44 13Q50 8 56 13L91 44 82 46V78Q82 87 73 87H61V66A11 11 0 0 0 39 66V87H27Q18 87 18 78V46Z', 4)],
    search: [188, ring(42, 42, 29, 13) + line('M64 64L87 87', 15)],
    plus: [138, line('M50 14V86M14 50H86', 19)],
    close: [3, line('M22 22L78 78M78 22L22 78', 18)],
    arrow: [31, line('M12 50H86M54 19L86 50 54 81', 16)],
    check: [105, line('M13 52L38 77 86 23', 18)],
    play: [322, fill('M24 19Q24 7 35 13L85 43Q95 50 85 57L35 87Q24 93 24 81Z', 5)],
    pause: [248, box(17, 13, 26, 74, 12) + box(57, 13, 26, 74, 12)],
    download: [209, line('M50 13V59M25 37L50 61 75 37M14 71V78Q14 86 23 86H77Q86 86 86 78V71', 12)],
    reload: [165, line('M82 36C70 5 24 6 15 40C5 78 57 108 84 65', 14) + fill('M86 13L85 43 56 40Z', 6)],
    menu: [288, line('M18 23H82M18 50H82M18 77H82', 15)],
    bell: [49, fill('M16 71Q30 53 26 38Q26 19 43 16A7 7 0 0 1 57 16Q74 19 74 38Q70 53 84 71Z M40 81H60Q58 92 50 92T40 81Z', 4)],
  },
  Studio: {
    camera: [216, fill('M8 36Q8 26 18 26H29L35 17H65L71 26H82Q92 26 92 36V73Q92 83 82 83H18Q8 83 8 73Z M31 54A19 19 0 1 0 69 54A19 19 0 1 0 31 54', 3) + disk(50, 54, 10)],
    music: [328, fill('M33 70V26L82 15V62H72V36L43 43V70Z', 3) + ellipse(29, 73, 16, 13) + ellipse(69, 64, 15, 13)],
    headphones: [260, line('M15 63V47C15 1 85 1 85 47V63', 12) + box(8, 47, 26, 40, 11) + box(66, 47, 26, 40, 11)],
    cursor: [24, fill('M20 11L86 53 60 57 74 82 58 90 44 63 26 84Z', 5)],
    mic: [197, box(34, 6, 32, 52, 16) + line('M20 44C20 80 80 80 80 44M50 72V89M37 90H63', 9)],
    palette: [337, fill('M54 89C19 92 2 66 12 38C22 8 64 1 83 26C99 44 90 68 70 63C54 57 46 67 57 76Q66 87 54 89Z M24 52a7 7 0 1 0 14 0a7 7 0 1 0 -14 0 M34 30a7 7 0 1 0 14 0a7 7 0 1 0 -14 0 M58 32a7 7 0 1 0 14 0a7 7 0 1 0 -14 0', 3)],
    folder: [44, fill('M8 28Q8 18 18 18H39L48 28H83Q92 28 92 40V43H8Z M8 51H92V73Q92 83 82 83H18Q8 83 8 73Z', 3)],
    cloud: [202, fill('M27 79A19 19 0 0 1 23 41C20 9 64 7 68 35C94 32 103 79 72 79Z', 4)],
    terminal: [126, line('M17 23L42 49 17 75M52 76H86', 15)],
    sliders: [313, line('M15 23H85M15 50H85M15 77H85', 9) + disk(32, 23, 11) + disk(68, 50, 11) + disk(42, 77, 11)],
    film: [264, fill('M18 17H82Q91 17 91 26V74Q91 83 82 83H18Q9 83 9 74V26Q9 17 18 17Z M30 29H70V71H30Z M16 27H23V38H16Z M16 45H23V56H16Z M16 63H23V74H16Z M77 27H84V38H77Z M77 45H84V56H77Z M77 63H84V74H77Z')],
    wand: [55, line('M15 85L60 40', 14) + fill('M67 9L74 21 88 21 79 32 83 46 69 41 57 49 57 34 46 26 61 22Z', 4) + disk(24, 29, 7) + disk(71, 74, 7)],
  },
  Outside: {
    sun: [48, disk(50, 50, 21) + repeat(8, line('M50 11V18', 10))],
    moon: [231, fill('M69 14C31 13 23 80 82 73A40 40 0 1 1 69 14Z', 5)],
    planet: [291, tilt(-24, fill('M21 48A29 29 0 0 1 79 48Q46 55 21 48Z M24 69Q50 74 76 69Q50 96 24 69Z', 3) + line('M12 44C-7 58 22 61 50 61S107 58 88 44', 8))],
    leaf: [97, fill('M15 67C2 32 44 21 86 12Q91 84 35 84L16 91 59 39Z', 5)],
    butterfly: [299, fill('M50 44C14 -6 -8 18 21 51C-3 74 25 110 50 62C75 110 103 74 79 51C108 18 86 -6 50 44Z', 4) + ellipse(50, 50, 6, 20)],
    cherry: [354, disk(28, 67, 20) + disk(73, 72, 18) + line('M28 62Q51 35 57 14Q57 42 73 62', 8) + fill('M53 17Q38 3 18 14Q27 33 53 17Z', 3)],
    mushroom: [12, fill('M16 53Q4 54 10 41C26 1 74 1 90 41Q96 54 84 53Z M27 34a5 5 0 1 0 10 0a5 5 0 1 0 -10 0 M46 24a5 5 0 1 0 10 0a5 5 0 1 0 -10 0 M62 38a5 5 0 1 0 10 0a5 5 0 1 0 -10 0 M35 62H65L70 80Q71 89 61 89H39Q29 89 30 80Z', 3)],
    clover: [132, repeat(4, fill('M50 51C10 11 39 -2 50 16C61 -2 90 11 50 51Z'))],
    drop: [186, fill('M50 9C42 24 17 46 17 61A33 32 0 1 0 83 61C83 46 58 24 50 9Z', 4)],
    snowflake: [200, repeat(6, line('M50 50V10M38 18L50 30 62 18', 8))],
    wave: [218, line('M12 34Q21 16 31 34T50 34T69 34T88 34M12 66Q21 48 31 66T50 66T69 66T88 66', 12)],
    flame: [20, fill('M50 9C65 20 75 34 72 48L82 38C97 65 79 89 60 91C69 73 58 65 50 54Q46 68 39 73Q33 80 40 91C12 84 8 51 25 33Q25 47 34 48Q51 35 50 9Z', 4)],
  },
  Objects: {
    plane: [211, tilt(40, fill('M44 17Q50 -1 56 17L59 36 90 54V62L58 55 56 75 67 83V89L50 85 33 89V83L44 75 42 55 10 62V54L41 36Z', 4))],
    globe: [161, ring(50, 50, 38, 9) + line('M12 50H88M50 12C27 12 27 88 50 88C73 88 73 12 50 12', 8)],
    pin: [359, fill('M50 92Q17 63 17 42A33 33 0 1 1 83 42Q83 63 50 92Z M36 41A14 14 0 1 0 64 41A14 14 0 1 0 36 41Z', 3)],
    compass: [252, ring(50, 50, 38, 10) + tilt(38, fill('M50 26L61 50 50 74 39 50Z', 5))],
    key: [35, ring(64, 36, 23, 13) + line('M48 52L14 86M21 80L32 90M34 66L43 75', 12)],
    anchor: [222, ring(50, 22, 12) + line('M50 34V87M32 47H68M14 61Q50 111 86 61M14 75V60H27M86 75V60H73', 10)],
    diamond: [179, fill('M9 39L25 16H40L31 39Z M40 39L50 18 60 39Z M60 16H75L91 39H69Z M10 47H31L42 81Z M40 47H60L50 88Z M69 47H90L58 81Z', 3)],
    crown: [50, fill('M19 68L10 26 35 46 50 13 65 46 90 26 81 68Z', 5) + line('M24 83H76', 10)],
    smile: [52, disk(32, 32, 9) + disk(68, 32, 9) + line('M14 53C24 90 76 90 86 53', 14)],
    bow: [333, fill('M36 53Q7 69 9 48V30Q8 8 37 35Z M64 53Q93 69 91 48V30Q92 8 63 35Z M39 60L25 82 42 77 48 61Z M61 60L75 82 58 77 52 61Z', 5) + disk(50, 45, 10)],
    gamepad: [270, fill('M30 25Q50 28 70 25Q86 22 91 61C96 81 83 88 66 67H34C17 88 4 81 9 61Q14 22 30 25Z M25 34H34V42H42V51H34V59H25V51H17V42H25Z M56 52a6 6 0 1 0 12 0a6 6 0 1 0 -12 0 M70 40a6 6 0 1 0 12 0a6 6 0 1 0 -12 0')],
    paw: [341, tilt(-25, ellipse(24, 24, 9, 13)) + tilt(25, ellipse(76, 24, 9, 13)) + ellipse(37, 23, 10, 14) + ellipse(63, 23, 10, 14) + fill('M50 45C30 45 4 97 40 86Q50 82 60 86C96 97 70 45 50 45Z', 3)],
  },
}
