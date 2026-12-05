// BMO's whole "mind": 4 numbers (weights), one per feature, plus the math
// that turns them into choices and the rule that changes them after a rating.

class BMO {
  // features:  the feature names, e.g. ['red', 'round', 'shiny', 'small']
  // settings:  { temperature, learningRate, startSpread } from data.js
  constructor(features, settings) {
    this.features = features;
    this.temperature = settings.temperature;   // how random BMO's picks are
    this.learningRate = settings.learningRate; // how big each nudge is

    // A new BMO starts with small random weights: it has no real taste yet.
    this.weights = {};
    for (const feature of features) {
      this.weights[feature] = (Math.random() * 2 - 1) * settings.startSpread;
    }
  }

  // How much BMO likes one fruit: add up the weight of each feature it has.
  score(fruit) {
    let total = 0;
    for (const feature of this.features) {
      total += fruit.features[feature] * this.weights[feature];
    }
    return total;
  }

  // Softmax: turn the score of every fruit in the tray into a chance of
  // picking it. The chances add up to 1 (100%).
  chances(tray) {
    const boosted = tray.map(fruit => Math.exp(this.score(fruit) / this.temperature));
    const total = boosted.reduce((a, b) => a + b, 0);
    return boosted.map(b => b / total);
  }

  // Roll a die weighted by those chances. Returns the index of the picked fruit.
  pick(tray) {
    const odds = this.chances(tray);
    let roll = Math.random();
    for (let i = 0; i < odds.length; i++) {
      roll -= odds[i];
      if (roll < 0) return i;
    }
    return odds.length - 1;
  }

  // REINFORCE: after a rating (+1 good, -1 bad), nudge each weight toward the
  // features that made the picked fruit different from a typical pick.
  learn(tray, pickedIndex, rating) {
    const odds = this.chances(tray);
    const picked = tray[pickedIndex];
    for (const feature of this.features) {
      // How much of this feature BMO's pick usually has in this tray.
      let expected = 0;
      tray.forEach((fruit, i) => expected += odds[i] * fruit.features[feature]);

      this.weights[feature] += this.learningRate * rating * (picked.features[feature] - expected);
    }
  }

  // How many times more likely BMO is to pick a fruit with this feature than
  // one without it. Above 1 means BMO likes it; below 1 means it avoids it.
  timesMoreLikely(feature) {
    return Math.exp(this.weights[feature] / this.temperature);
  }
}
