/**
 * E-mail domains of Czech universities whose students use Kvintet for free (story #257). A listed
 * domain also covers its subdomains (`student.cuni.cz`, `stud.fit.vutbr.cz`), so list only the
 * university's own domain. Staff share these domains and pass too: accepted for the pilot.
 *
 * Maintained by the team: add or remove a domain in a PR. Sources: the MŠMT register of
 * universities, cross-checked against JetBrains/swot (`lib/domains/cz`), which also lists schools
 * that are not universities, so do not copy it wholesale.
 */
export const UNIVERSITY_DOMAINS: readonly string[] = [
  // Public universities
  'amu.cz',
  'famu.cz', // AMU's film faculty has its own domain
  'avu.cz',
  'cuni.cz',
  'matfyz.cz', // Charles University's faculty of mathematics and physics
  'cvut.cz',
  'czu.cz',
  'jamu.cz',
  'jcu.cz',
  'mendelu.cz',
  'muni.cz',
  'osu.cz',
  'slu.cz',
  'tul.cz',
  'uhk.cz',
  'ujep.cz',
  'umprum.cz',
  'upce.cz',
  'upol.cz',
  'utb.cz',
  'vfu.cz',
  'vsb.cz',
  'vscht.cz',
  'vse.cz',
  'vspj.cz',
  'vstecb.cz',
  'vut.cz',
  'vutbr.cz',
  'zcu.cz',
  // State universities
  'polac.cz',
  'unob.cz',
  // Private universities
  'aauni.edu',
  'ambis.cz',
  'archip.eu',
  'bibs.cz',
  'cevro.cz',
  'edukomplex.cz',
  'infovsem.cz',
  'mup.cz',
  'mvso.cz',
  'palestra.cz',
  'praguecityuniversity.cz',
  'savs.cz',
  'sting.cz',
  'ujak.cz',
  'unicorncollege.cz',
  'unicornuniversity.net',
  'unyp.cz',
  'vsci.cz',
  'vsem.cz',
  'vsers.cz',
  'vsfs.cz',
  'vsh.cz',
  'vskk.cz',
  'vslg.cz',
  'vsmvv.cz',
  'vspp.cz',
  'vszdrav.cz',
];
