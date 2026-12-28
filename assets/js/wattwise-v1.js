/* WattWise Hub v1 - All 16 Interactive Calculators + Search/Filter + GA4 Events */
(function () {
  "use strict";

  // Mobile menu
  var header = document.querySelector(".site-header");
  var toggle = document.querySelector(".menu-toggle");
  if (header && toggle) {
    toggle.addEventListener("click", function () {
      var open = header.classList.toggle("nav-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  // GA4 interaction helper
  var trackedCalc = false;
  function trackCalc(slug) {
    if (trackedCalc) return;
    trackedCalc = true;
    if (typeof window.gtag === "function") {
      window.gtag("event", "calculator_used", { tool_slug: slug });
    }
  }

  // Directory search & category filter
  var searchInput = document.getElementById("hub-search");
  var filterBtns = document.querySelectorAll(".tab-btn[data-cat]");
  var cards = document.querySelectorAll(".card[data-cat]");
  var activeCat = "all";

  function applyFilters() {
    var q = searchInput ? searchInput.value.trim().toLowerCase() : "";
    cards.forEach(function (card) {
      var cat = card.getAttribute("data-cat") || "";
      var text = (card.textContent || "").toLowerCase();
      var catOk = activeCat === "all" || cat === activeCat;
      var qOk = !q || text.indexOf(q) !== -1;
      card.classList.toggle("hidden", !(catOk && qOk));
    });
  }
  if (searchInput) searchInput.addEventListener("input", applyFilters);
  filterBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      activeCat = btn.getAttribute("data-cat");
      filterBtns.forEach(function (b) { b.classList.remove("active"); });
      btn.classList.add("active");
      applyFilters();
    });
  });

  // Helper formatters
  function val(id, def) {
    var el = document.getElementById(id);
    if (!el) return def;
    var n = parseFloat(el.value);
    return isNaN(n) ? def : n;
  }
  function setText(id, txt) {
    var el = document.getElementById(id);
    if (el) el.textContent = txt;
  }
  function money(n) { return "$" + (isFinite(n) ? n.toFixed(2) : "0.00"); }
  function money0(n) { return "$" + (isFinite(n) ? Math.round(n).toLocaleString("en-US") : "0"); }
  function num(n, d) { return isFinite(n) ? n.toFixed(d === undefined ? 1 : d) : "0"; }

  // Preset buttons
  document.querySelectorAll(".preset-btn[data-preset]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      try {
        var data = JSON.parse(btn.getAttribute("data-preset"));
        Object.keys(data).forEach(function (k) {
          var el = document.getElementById(k);
          if (el) el.value = data[k];
        });
        runActiveCalculator();
      } catch (e) {}
    });
  });

  var calcRoot = document.querySelector("[data-calc]");
  if (!calcRoot) return;
  var calcId = calcRoot.getAttribute("data-calc");

  function runActiveCalculator() {
    if (calcId === "power-station-runtime") {
      var wh = Math.max(50, val("wh", 1024));
      var loadW = Math.max(5, val("loadW", 120));
      var chem = val("chem", 0.95);
      var eff = val("eff", 0.85);
      var usable = wh * chem * eff;
      var hours = usable / loadW;
      var days = hours / 24;
      setText("res-main", num(hours, 1) + " Hours");
      setText("res-sub", "Estimated real-world runtime at " + loadW + "W continuous load");
      setText("r1", Math.round(usable) + " Wh");
      setText("r2", num(days, 2) + " Days");
      setText("r3", Math.round((1 - eff) * 100) + "% Lost");
      setText("r4", Math.round(chem * 100) + "% Usable");
      setText("res-note", "Real stations lose 10% to 15% converting battery DC into wall AC power, so real runtime is always shorter than simple Wh divided by Watts.");
    }
    else if (calcId === "solar-generator-sizing") {
      var watts = Math.max(10, val("watts", 250));
      var hrs = Math.max(1, val("hrs", 8));
      var surge = Math.max(watts, val("surge", 1200));
      var sun = Math.max(1, val("sun", 4.5));
      var dailyWh = watts * hrs;
      var reqWh = (dailyWh / 0.85) * 1.15;
      var invW = Math.ceil((Math.max(watts * 1.25, surge)) / 100) * 100;
      var solarW = Math.ceil((reqWh / (sun * 0.80)) / 50) * 50;
      setText("res-main", Math.round(reqWh).toLocaleString("en-US") + " Wh");
      setText("res-sub", "Minimum battery capacity needed (includes 15% inverter loss + 15% safety buffer)");
      setText("r1", invW.toLocaleString("en-US") + " W");
      setText("r2", solarW + " W");
      setText("r3", dailyWh.toLocaleString("en-US") + " Wh");
      setText("r4", reqWh <= 1200 ? "1 kWh Class" : (reqWh <= 2400 ? "2 kWh Class" : "3+ kWh Expandable"));
      setText("res-note", "Make sure your chosen station clears both the battery Wh AND the " + invW + "W surge rating so motors or compressors do not trip it.");
    }
    else if (calcId === "generator-sizing") {
      var checks = document.querySelectorAll(".gen-check:checked");
      var runTotal = 0;
      var maxExtraSurge = 0;
      checks.forEach(function (c) {
        var r = parseFloat(c.getAttribute("data-run")) || 0;
        var s = parseFloat(c.getAttribute("data-surge")) || 0;
        runTotal += r;
        if (s > maxExtraSurge) maxExtraSurge = s;
      });
      var customRun = Math.max(0, val("customRun", 0));
      runTotal += customRun;
      var peakStart = runTotal + maxExtraSurge;
      var recRun = Math.ceil((runTotal * 1.2) / 500) * 500;
      var recPeak = Math.ceil((peakStart * 1.1) / 500) * 500;
      setText("res-main", Math.max(2000, recPeak).toLocaleString("en-US") + " Starting W");
      setText("res-sub", "Recommended generator peak size (with 20% running headroom)");
      setText("r1", runTotal.toLocaleString("en-US") + " W");
      setText("r2", peakStart.toLocaleString("en-US") + " W");
      setText("r3", Math.max(1500, recRun).toLocaleString("en-US") + " W");
      setText("r4", checks.length + " Items Selected");
      setText("res-note", "Only your single largest motor surge (+" + maxExtraSurge + "W) is added on top of running watts, assuming you turn appliances on one by one.");
    }
    else if (calcId === "generator-fuel-cost") {
      var kw = Math.max(1, val("genKw", 5));
      var loadPct = Math.min(100, Math.max(20, val("loadPct", 50))) / 100;
      var fuelType = val("fuelType", 1); // 1=gasoline, 1.25=propane
      var fuelPrice = Math.max(0.5, val("fuelPrice", 3.5));
      var tankGal = Math.max(1, val("tankGal", 5));
      var gph = (kw * loadPct * 0.14 + 0.18) * fuelType;
      var costHr = gph * fuelPrice;
      var costDay = costHr * 24;
      var tankHrs = tankGal / gph;
      setText("res-main", money(costDay) + " / day");
      setText("res-sub", "Estimated 24-hour outage fuel cost at " + Math.round(loadPct * 100) + "% load");
      setText("r1", num(gph, 2) + " gal/hr");
      setText("r2", money(costHr) + " / hr");
      setText("r3", num(tankHrs, 1) + " hrs");
      setText("r4", num(gph * 24, 1) + " gal/day");
      setText("res-note", "Running a generator at 50% load instead of near 100% saves fuel and extends engine life during multi-day power outages.");
    }
    else if (calcId === "ev-charging-cost") {
      var bat = Math.max(15, val("bat", 75));
      var sPct = Math.min(95, Math.max(0, val("sPct", 20)));
      var tPct = Math.min(100, Math.max(sPct + 5, val("tPct", 80)));
      var rate = Math.max(0.02, val("rate", 0.18));
      var eff = val("evEff", 0.90);
      var milesMo = Math.max(100, val("milesMo", 1000));
      var miKwh = Math.max(1.5, val("miKwh", 3.4));
      var netKwh = bat * ((tPct - sPct) / 100);
      var gridKwh = netKwh / eff;
      var sessCost = gridKwh * rate;
      var moKwh = (milesMo / miKwh) / eff;
      var moCost = moKwh * rate;
      var per100 = (100 / miKwh / eff) * rate;
      setText("res-main", money(sessCost) + " / charge");
      setText("res-sub", "Grid cost to charge from " + sPct + "% to " + tPct + "% (" + num(gridKwh, 1) + " kWh from wall)");
      setText("r1", money(moCost) + " / mo");
      setText("r2", money(per100) + " / 100 mi");
      setText("r3", num(netKwh, 1) + " kWh");
      setText("r4", num(gridKwh - netKwh, 1) + " kWh loss");
      setText("res-note", "Charging at home with a 240V Level 2 charger is typically 50% to 70% cheaper than public DC fast chargers.");
    }
    else if (calcId === "ev-charging-time") {
      var bat = Math.max(15, val("bat", 75));
      var sPct = Math.min(95, Math.max(0, val("sPct", 20)));
      var tPct = Math.min(100, Math.max(sPct + 5, val("tPct", 80)));
      var kw = Math.max(1.1, val("chgKw", 7.6));
      var miKwh = Math.max(1.5, val("miKwh", 3.4));
      var added = bat * ((tPct - sPct) / 100);
      var hrs = added / (kw * 0.90);
      var miPerHr = kw * 0.90 * miKwh;
      setText("res-main", num(hrs, 1) + " Hours");
      setText("res-sub", "Time to charge from " + sPct + "% to " + tPct + "% at " + kw + " kW");
      setText("r1", Math.round(miPerHr) + " mi / hr");
      setText("r2", num(added, 1) + " kWh added");
      setText("r3", Math.round(added * miKwh) + " mi range");
      setText("r4", kw <= 2 ? "Level 1 (120V)" : "Level 2 (240V)");
      setText("res-note", "Charging from 80% to 100% slows down automatically to protect your EV battery, so 20% to 80% is the fastest daily routine.");
    }
    else if (calcId === "ev-vs-gas-savings") {
      var milesYr = Math.max(1000, val("milesYr", 12000));
      var mpg = Math.max(8, val("mpg", 28));
      var gas = Math.max(1, val("gas", 3.50));
      var miKwh = Math.max(1.5, val("miKwh", 3.4));
      var rate = Math.max(0.02, val("rate", 0.18));
      var gasYr = (milesYr / mpg) * gas;
      var evYr = ((milesYr / miKwh) / 0.90) * rate;
      var saveYr = gasYr - evYr;
      var save5 = saveYr * 5;
      setText("res-main", money0(saveYr) + " / year");
      setText("res-sub", saveYr >= 0 ? "Estimated annual fuel savings driving an EV vs gas" : "Gas is cheaper at these exact rates");
      setText("r1", money0(save5));
      setText("r2", money0(gasYr) + " / yr");
      setText("r3", money0(evYr) + " / yr");
      setText("r4", money(saveYr / 12) + " / mo");
      setText("res-note", "This compares pure fuel and electricity cost (including 10% home charging loss). EVs also skip oil changes and most brake wear.");
    }
    else if (calcId === "ev-tou-savings") {
      var milesMo = Math.max(100, val("milesMo", 1000));
      var miKwh = Math.max(1.5, val("miKwh", 3.4));
      var peak = Math.max(0.05, val("peak", 0.28));
      var offPeak = Math.max(0.02, val("offPeak", 0.11));
      var kwhMo = (milesMo / miKwh) / 0.90;
      var peakCost = kwhMo * peak;
      var offCost = kwhMo * offPeak;
      var saveMo = peakCost - offCost;
      setText("res-main", money(saveMo * 12) + " / year");
      setText("res-sub", "Saved simply by scheduling overnight off-peak charging");
      setText("r1", money(saveMo) + " / mo");
      setText("r2", money(peakCost) + " / mo");
      setText("r3", money(offCost) + " / mo");
      setText("r4", Math.round(((peak - offPeak) / peak) * 100) + "% Cheaper");
      setText("res-note", "Always check if switching to a Time-of-Use utility plan raises your daytime AC rates before enrolling.");
    }
    else if (calcId === "solar-system-size") {
      var kwhMo = Math.max(100, val("kwhMo", 900));
      var sun = Math.max(2, val("sun", 4.5));
      var offset = Math.min(120, Math.max(20, val("offset", 100))) / 100;
      var panelW = Math.max(250, val("panelW", 420));
      var dailyNeed = (kwhMo * offset) / 30;
      var kwSize = dailyNeed / (sun * 0.80);
      var panels = Math.ceil((kwSize * 1000) / panelW);
      var roofSqft = Math.round(panels * 19.5);
      setText("res-main", num(kwSize, 1) + " kW System");
      setText("res-sub", "Needs roughly " + panels + " solar panels (" + panelW + "W each)");
      setText("r1", panels + " Panels");
      setText("r2", roofSqft + " sq ft");
      setText("r3", Math.round(kwhMo * offset * 12).toLocaleString("en-US") + " kWh/yr");
      setText("r4", money0(kwSize * 2850));
      setText("res-note", "Includes a realistic 20% real-world loss factor for heat, inverter conversion, dust, and wiring.");
    }
    else if (calcId === "solar-payback-roi") {
      var gross = Math.max(3000, val("gross", 22000));
      var rebate = Math.max(0, val("rebate", 4000));
      var moSave = Math.max(30, val("moSave", 190));
      var infl = Math.max(0, val("infl", 3.5)) / 100;
      var netCost = Math.max(1000, gross - rebate);
      var cum = 0;
      var payback = 25;
      var found = false;
      for (var y = 1; y <= 25; y++) {
        var yrSave = (moSave * 12) * Math.pow(1 + infl, y - 1) * Math.pow(0.995, y - 1);
        var prev = cum;
        cum += yrSave;
        if (!found && cum >= netCost) {
          payback = (y - 1) + ((netCost - prev) / yrSave);
          found = true;
        }
      }
      var netProfit = cum - netCost;
      var roiPct = (netProfit / netCost) * 100;
      setText("res-main", found ? num(payback, 1) + " Years" : "25+ Years");
      setText("res-sub", "Estimated breakeven point on " + money0(netCost) + " net system cost");
      setText("r1", money0(netProfit));
      setText("r2", Math.round(roiPct) + "%");
      setText("r3", money0(netCost));
      setText("r4", money0(cum));
      setText("res-note", "Models 0.5% yearly panel output aging alongside " + num(infl * 100, 1) + "% annual utility rate increases over 25 years.");
    }
    else if (calcId === "home-battery-sizing") {
      var dailyKwh = Math.max(2, val("dailyKwh", 14));
      var days = Math.max(0.5, val("days", 1.5));
      var dod = val("dod", 0.90);
      var reqKwh = (dailyKwh * days) / (dod * 0.90);
      var pwUnits = Math.ceil(reqKwh / 13.5);
      setText("res-main", num(reqKwh, 1) + " kWh");
      setText("res-sub", "Total home battery bank capacity for " + days + " days of essential backup");
      setText("r1", pwUnits + (pwUnits === 1 ? " Unit" : " Units"));
      setText("r2", num(dailyKwh * days, 1) + " kWh");
      setText("r3", money0(reqKwh * 750));
      setText("r4", Math.round(dod * 100) + "% Usable");
      setText("res-note", "Unit estimate assumes standard 13.5 kWh whole-home batteries (like Powerwall 3 or stacked 5 kWh LiFePO4 modules).");
    }
    else if (calcId === "solar-charge-time") {
      var batWh = Math.max(100, val("batWh", 1024));
      var panelW = Math.max(20, val("panelW", 200));
      var cond = val("cond", 0.78);
      var sunHrs = Math.max(1, val("sunHrs", 5));
      var realW = panelW * cond;
      var hrs = batWh / realW;
      var days = hrs / sunHrs;
      setText("res-main", num(hrs, 1) + " Sun Hours");
      setText("res-sub", "Real solar output is about " + Math.round(realW) + "W from your " + panelW + "W panel");
      setText("r1", num(days, 1) + " Days");
      setText("r2", Math.round(realW) + " W real");
      setText("r3", Math.round(realW * sunHrs) + " Wh / day");
      setText("r4", Math.round(cond * 100) + "% Yield");
      setText("res-note", "Portable solar panels rarely hit 100% sticker watts due to sun angle, clouds, and heat. Expect 70% to 80% on a clear day.");
    }
    else if (calcId === "appliance-cost") {
      var w = Math.max(1, val("appW", 1500));
      var hrs = Math.min(24, Math.max(0.1, val("appHrs", 4)));
      var rate = Math.max(0.02, val("rate", 0.18));
      var kwhDay = (w * hrs) / 1000;
      var dayCost = kwhDay * rate;
      var moCost = dayCost * 30;
      var yrCost = dayCost * 365;
      setText("res-main", money(moCost) + " / month");
      setText("res-sub", "Running a " + w + "W appliance for " + hrs + " hours every day");
      setText("r1", money(dayCost) + " / day");
      setText("r2", money(yrCost) + " / year");
      setText("r3", num(kwhDay * 30, 1) + " kWh/mo");
      setText("r4", money((w / 1000) * rate) + " / hr");
      setText("res-note", "Heating elements (space heaters, dryers, water heaters) use 10x to 20x more electricity than TVs, fans, or laptops.");
    }
    else if (calcId === "heat-pump-vs-gas") {
      var eRate = Math.max(0.02, val("eRate", 0.18));
      var gRate = Math.max(0.3, val("gRate", 1.50));
      var cop = Math.max(1.2, val("cop", 3.0));
      var afue = Math.min(99, Math.max(60, val("afue", 85))) / 100;
      var thermsMo = Math.max(10, val("thermsMo", 80));
      var mmbtuHeat = (thermsMo * 0.1) * afue;
      var hpPerMmbtu = (293.07 / cop) * eRate;
      var gasPerMmbtu = (10 / afue) * gRate;
      var hpMo = mmbtuHeat * hpPerMmbtu;
      var gasMo = thermsMo * gRate;
      var diff = gasMo - hpMo;
      setText("res-main", diff >= 0 ? "Heat Pump Saves " + money(diff) + "/mo" : "Gas Saves " + money(-diff) + "/mo");
      setText("res-sub", "Monthly winter heating comparison at your local utility rates");
      setText("r1", money(hpMo) + " / mo");
      setText("r2", money(gasMo) + " / mo");
      setText("r3", money(hpPerMmbtu));
      setText("r4", money(gasPerMmbtu));
      setText("res-note", "A heat pump beats natural gas whenever your electricity rate ($/kWh) stays below roughly 10% to 12% of your gas price per therm.");
    }
    else if (calcId === "ac-btu-cost") {
      var sqft = Math.max(50, val("sqft", 350));
      var sunMod = val("sunMod", 1.0);
      var seer = Math.max(8, val("seer", 15));
      var hrs = Math.min(24, Math.max(1, val("hrs", 8)));
      var rate = Math.max(0.02, val("rate", 0.18));
      var btu = Math.ceil((sqft * 22 * sunMod) / 1000) * 1000;
      var avgWatts = (btu / seer) * 0.65; // compressor duty cycle ~65%
      var moKwh = (avgWatts * hrs * 30) / 1000;
      var moCost = moKwh * rate;
      setText("res-main", btu.toLocaleString("en-US") + " BTU");
      setText("res-sub", "Recommended cooling capacity for a " + sqft + " sq ft room");
      setText("r1", money(moCost) + " / mo");
      setText("r2", Math.round(avgWatts) + " W avg");
      setText("r3", num(moKwh, 0) + " kWh/mo");
      setText("r4", num(btu / 12000, 2) + " Tons");
      setText("res-note", "An oversized AC cools too fast without removing humidity, leaving the room clammy and wasting electricity.");
    }
    else if (calcId === "watts-amps-volts") {
      var watts = Math.max(0, val("wIn", 1500));
      var volts = Math.max(1, val("vIn", 120));
      var breaker = Math.max(10, val("breaker", 15));
      var amps = watts / volts;
      var safeLimit = breaker * 0.80;
      var pct = (amps / breaker) * 100;
      var safe = amps <= safeLimit;
      setText("res-main", num(amps, 2) + " Amps");
      setText("res-sub", watts + "W on a " + volts + "V circuit (" + Math.round(pct) + "% of a " + breaker + "A breaker)");
      setText("r1", safe ? "Safe Continuous" : "Over 80% Limit");
      setText("r2", num(safeLimit, 1) + " A max");
      setText("r3", Math.round(safeLimit * volts) + " W safe");
      setText("r4", Math.round(breaker * volts) + " W peak");
      setText("res-note", "Electrical safety rules recommend keeping continuous loads (running 3+ hours) at or below 80% of the circuit breaker rating.");
    }
  }

  calcRoot.querySelectorAll("input, select").forEach(function (el) {
    el.addEventListener("input", function () {
      trackCalc(calcId);
      runActiveCalculator();
    });
    el.addEventListener("change", function () {
      trackCalc(calcId);
      runActiveCalculator();
    });
  });

  runActiveCalculator();
})();
