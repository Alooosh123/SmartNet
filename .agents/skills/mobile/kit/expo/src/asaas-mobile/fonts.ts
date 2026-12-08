import { fonts } from './theme';

/**
 * The five official Thmanyah OTF files, for `useFonts(fontFiles)` in the root layout.
 *
 * Use the files exactly as they come in the official package (https://font.thmanyah.com/): the licence
 * forbids renaming, converting or subsetting them. It allows them inside a built app but not as files
 * anyone can download, so they live in `assets/fonts/thmanyah/`, are listed in `.gitignore`, and
 * reach EAS builds through `.easignore`.
 * Never use the web kit's .woff2 files: they are a converted format and phones cannot load them.
 */
export const fontFiles = {
  [fonts.regular]: require('../../assets/fonts/thmanyah/thmanyahsans-Regular.otf'),
  [fonts.medium]: require('../../assets/fonts/thmanyah/thmanyahsans-Medium.otf'),
  [fonts.bold]: require('../../assets/fonts/thmanyah/thmanyahsans-Bold.otf'),
  [fonts.display]: require('../../assets/fonts/thmanyah/thmanyahserifdisplay-Bold.otf'),
  [fonts.text]: require('../../assets/fonts/thmanyah/thmanyahseriftext-Regular.otf'),
};
