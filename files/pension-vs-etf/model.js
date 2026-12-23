/* The arithmetic behind the interactive charts: the same formulas as the Python package
   pension-vs-etf (contributions.py and simulation.py), with the parameters read from data.json.
   No page access here, so that Node can test it. */
(function (root) {
  'use strict';

  function model(data) {
    const { rules, fund, etf, years } = data.settings;
    const brackets = [...rules.brackets, [Infinity, rules.top_rate]];
    const grid = data.etf_contributions;
    const step = grid[1] - grid[0];
    const governmentShare = data.components.filter(c => c.government).reduce((sum, c) => sum + c.weight, 0);

    function incomeTax(taxable) {
      let tax = 0, lower = 0;
      for (const [limit, rate] of brackets) {
        if (taxable <= lower) break;
        tax += (Math.min(taxable, limit) - lower) * rate;
        lower = limit;
      }
      return tax;
    }

    /* The yearly flows of a gross salary: `etf` is the worker's net cost of the fund. */
    function flows(ral, employerRate = rules.employer_rate) {
      const employer = employerRate * ral;
      const worker = rules.contribution - employer;
      const taxable = ral * (1 - rules.social_security_rate);
      const saving = incomeTax(taxable) - incomeTax(Math.max(taxable - worker, 0));
      return { ral, taxable, employer, worker, saving, etf: worker - saving };
    }

    /* Value of a curve on the grid of yearly contributions to the ETF. */
    function interpolate(curve, amount) {
      const at = Math.max(0, Math.min((amount - grid[0]) / step, grid.length - 1));
      const i = Math.min(Math.floor(at), grid.length - 2);
      return curve[i] + (curve[i + 1] - curve[i]) * (at - i);
    }

    /* Share of the paths in which the fund is ahead, for every year. */
    const fundAhead = (amount, name, measure = 'net') =>
      data.fund_ahead[name][measure].map(curve => interpolate(curve, amount));

    /* The yearly contribution with which the ETF is ahead in half of the paths, or null when it
       lies outside the grid. */
    function evenAmount(name, year) {
      const curve = data.fund_ahead[name].net[year - 1];
      const i = curve.findIndex(share => share <= .5);
      if (i < 1) return null;
      return grid[i - 1] + step * (curve[i - 1] - .5) / (curve[i - 1] - curve[i]);
    }

    const benefitTax = year => Math.max(
      fund.benefit_tax_max - fund.benefit_tax_step * Math.max(year - fund.benefit_tax_after, 0), fund.benefit_tax_min);

    /* Net value of the fund, year by year, with a constant monthly return, of which `government`
       is earned by government bonds. */
    function fundPlan(monthly, government) {
      const net = [], invested = (rules.contribution - fund.membership_fee) / 12;
      let value = 0, resultGovernment = 0, resultOther = 0;
      for (let month = 1; month <= years * 12; month++) {
        value += invested;
        const earned = value * monthly, fromGovernment = value * government;
        const cost = value * fund.management_cost / 12;
        value += earned - cost;
        resultGovernment += fromGovernment - cost * governmentShare;
        resultOther += earned - fromGovernment - cost * (1 - governmentShare);
        if (month % 12 === 0) {
          value -= fund.tax_rate * (resultOther + fund.government_taxable_share * resultGovernment);
          resultGovernment = resultOther = 0;
          const year = month / 12;
          net.push(value - benefitTax(year) * Math.min(value, rules.contribution * year));
        }
      }
      return net;
    }

    /* Net value of 1 euro a year in an ETF, year by year, with a constant monthly return. */
    function etfPlan(monthly, name = 'world') {
      const net = [];
      let value = 0, duty = 0;
      for (let month = 1; month <= years * 12; month++) {
        value = (value + 1 / 12) * (1 + monthly - etf.ter[name] / 12);
        if (month % 12 === 0) {
          const stamp = etf.stamp_duty * value;
          value -= stamp;
          duty += stamp;
          net.push(value - etf.gains_tax * Math.max(value + duty - month / 12, 0));
        }
      }
      return net;
    }

    return { flows, interpolate, fundAhead, evenAmount, benefitTax, fundPlan, etfPlan };
  }

  if (typeof module === 'object' && module.exports) module.exports = model;
  else root.pveModel = model;
})(typeof self === 'undefined' ? this : self);
