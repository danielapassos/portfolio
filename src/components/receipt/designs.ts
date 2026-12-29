// The sheet, the article targets and the paper simulation share these units.
export const width = 400
export const designs = {
  violet:   { label: 'Violet',   height: 576, rowTop: 198,    rowBottom: 306,    margin: 21 },
  portrait: { label: 'Portrait', height: 722, rowTop: 183.25, rowBottom: 319.75, margin: 42 },
  pocket:   { label: 'Pocket',   height: 706, rowTop: 267,    rowBottom: 375,    margin: 39 },
} as const
export type Design = keyof typeof designs
export const options = Object.keys(designs) as Design[]

// Leave unset for the computer stamp. To publish an approved halftone layer,
// copy the exported portrait.png to public/images/receipts/ and set the path
// below to '/images/receipts/portrait.png'. Keep the original photo private.
export const portraitLayerSrc: string | undefined = undefined
