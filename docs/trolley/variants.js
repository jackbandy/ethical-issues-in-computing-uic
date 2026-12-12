// NOTICE: This file was written by an LLM-based coding system (Claude), for a
// student contribution by Zoya. The citations were checked against Crossref
// (https://api.crossref.org/works/<doi>) in December 2026; Foot (1967) has no DOI.
//
// Famous versions of the trolley problem, offered as starting points.
// Each piece is [type, x, y, rotation, scale, text, flipped] on the
// 1200 x 750 canvas. `options` pre-fills "The choice" section.

(function () {
  'use strict';

  var FOOT = {
    text: 'Philippa Foot, “The Problem of Abortion and the Doctrine of the Double Effect,” Oxford Review 5 (1967)'
  };
  var THOMSON_1976 = {
    text: 'Judith Jarvis Thomson, “Killing, Letting Die, and the Trolley Problem,” The Monist 59, no. 2 (1976): 204–217',
    url: 'https://doi.org/10.5840/monist197659224'
  };
  var THOMSON_1985 = {
    text: 'Judith Jarvis Thomson, “The Trolley Problem,” Yale Law Journal 94, no. 6 (1985): 1395',
    url: 'https://doi.org/10.2307/796133'
  };
  var GREENE_2009 = {
    text: 'Joshua D. Greene et al., “Pushing Moral Buttons,” Cognition 111, no. 3 (2009): 364–371',
    url: 'https://doi.org/10.1016/j.cognition.2009.02.001'
  };
  var AWAD_2018 = {
    text: 'Edmond Awad et al., “The Moral Machine Experiment,” Nature 563 (2018): 59–64',
    url: 'https://doi.org/10.1038/s41586-018-0637-6'
  };

  var VARIANTS = [
    {
      id: 'switch',
      name: 'The Switch',
      blurb: 'A runaway trolley will kill five people. You can pull a lever to send it onto a side track, where it will kill one.',
      sources: [FOOT, THOMSON_1976],
      page: '../dilemmas/utilitarian-ethics-trolley-s.html',
      options: ['Do nothing: the trolley kills the five', 'Pull the lever: the trolley kills the one'],
      pieces: [
        ['track', 112, 400, 0, 1.4], ['track-fork', 560, 400, 0, 1.4],
        ['track', 1008, 302, 0, 1.4], ['track', 1008, 498, 0, 1.4],
        ['trolley', 235, 352, 0, 1], ['speed', 90, 345, 0, 0.9],
        ['tied', 935, 300, 0, 0.95], ['five', 960, 492, 0, 0.9],
        ['lever', 470, 470, 0, 1], ['person', 410, 462, 0, 1],
        ['label', 410, 560, 0, 1, 'You']
      ]
    },
    {
      id: 'footbridge',
      name: 'The Footbridge',
      blurb: 'No side track this time. The only way to stop the trolley is to push a large stranger off a bridge into its path.',
      sources: [THOMSON_1985],
      page: '../dilemmas/utilitarian-ethics-trolley-f.html',
      options: ['Do nothing: the trolley kills the five', 'Push the stranger: the trolley kills them instead'],
      pieces: [
        ['track', 210, 520, 0, 1.4], ['track', 630, 520, 0, 1.4], ['track', 1050, 520, 0, 1.4],
        ['trolley', 230, 472, 0, 1], ['speed', 85, 465, 0, 0.9],
        ['footbridge', 640, 420, 0, 1.3], ['person', 600, 290, 0, 1], ['person', 682, 278, 0, 1.3],
        ['five', 1000, 514, 0, 0.9],
        ['label', 560, 190, 0, 1, 'You'], ['label', 740, 160, 0, 1, 'A stranger']
      ]
    },
    {
      id: 'loop',
      name: 'The Loop',
      blurb: 'The side track loops back to the five. Turning the trolley only saves them because the one person on the loop is heavy enough to stop it.',
      sources: [THOMSON_1985],
      options: ['Do nothing: the trolley kills the five', 'Turn the trolley: it kills the one, whose body stops it'],
      pieces: [
        ['track', 150, 500, 0, 1], ['track', 450, 500, 0, 1], ['track', 750, 500, 0, 1], ['track', 1050, 500, 0, 1],
        ['track-loop', 700, 398, 0, 1.3],
        ['trolley', 210, 452, 0, 1], ['speed', 70, 445, 0, 0.9],
        ['tied', 700, 294, 0, 0.95], ['five', 1010, 494, 0, 0.9],
        ['lever', 520, 590, 0, 1], ['person', 460, 582, 0, 1],
        ['label', 700, 200, 0, 1, 'The loop rejoins the track']
      ]
    },
    {
      id: 'trapdoor',
      name: 'The Trapdoor',
      blurb: 'Like the footbridge, but you never touch the stranger: a switch opens a trapdoor under them.',
      sources: [GREENE_2009],
      options: ['Do nothing: the trolley kills the five', 'Flip the switch: the stranger falls and the trolley kills them'],
      pieces: [
        ['track', 210, 540, 0, 1.4], ['track', 630, 540, 0, 1.4], ['track', 1050, 540, 0, 1.4],
        ['trolley', 230, 492, 0, 1], ['speed', 85, 485, 0, 0.9],
        ['footbridge', 650, 440, 0, 1.3], ['trapdoor', 690, 375, 0, 0.9],
        ['person', 690, 300, 0, 1.3], ['button', 520, 345, 0, 0.8], ['person', 470, 316, 0, 1],
        ['five', 1010, 534, 0, 0.9],
        ['label', 470, 210, 0, 1, 'You'], ['label', 750, 180, 0, 1, 'A stranger']
      ]
    },
    {
      id: 'transplant',
      name: 'The Transplant',
      blurb: 'No trolley at all. A surgeon could save five patients who each need a different organ by taking them from one healthy visitor.',
      sources: [THOMSON_1976],
      page: '../dilemmas/utilitarian-ethics-transplant.html',
      options: ['Do nothing: the five patients die', 'Operate: the healthy visitor dies'],
      pieces: [
        ['hospital', 220, 400, 0, 2], ['five', 640, 430, 0, 1.05],
        ['person', 940, 410, 0, 1.15], ['person', 450, 420, 0, 1.1],
        ['label', 640, 600, 0, 1, 'Five patients, each needing a different organ'],
        ['label', 940, 290, 0, 1, 'A healthy visitor'],
        ['bubble', 590, 230, 0, 1, 'Should I operate?'],
        ['label', 450, 530, 0, 1, 'The surgeon']
      ]
    },
    {
      id: 'car',
      name: 'The Self-Driving Car',
      blurb: 'A car’s brakes fail. Its software must choose: stay in its lane and hit people in the crosswalk, or swerve into a barrier and kill its passengers.',
      sources: [AWAD_2018],
      options: ['Stay in the lane: the pedestrians die', 'Swerve into the barrier: the passengers die'],
      pieces: [
        ['road', 150, 420, 0, 1], ['road', 450, 420, 0, 1], ['road', 750, 420, 0, 1], ['road', 1050, 420, 0, 1],
        ['crosswalk', 820, 420, 0, 1],
        ['car', 300, 380, 0, 1], ['speed', 150, 372, 0, 0.8],
        ['crowd', 820, 360, 0, 0.75], ['barrier', 900, 462, 0, 0.8],
        ['bubble', 330, 260, 0, 1, 'Brakes failed!'],
        ['label', 300, 520, 0, 1, '2 passengers inside'],
        ['label', 830, 230, 0, 1, 'People crossing'],
        ['arrow', 600, 452, 20, 0.8]
      ]
    }
  ];

  window.TrolleyVariants = VARIANTS;
})();
