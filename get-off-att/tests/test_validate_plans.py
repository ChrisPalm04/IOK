#!/usr/bin/env python3
"""Unit tests for the plans.json rules in pipeline/validate.py: AT&T-network labels and payoff fields.

Run from get-off-att/:  python3 tests/test_validate_plans.py
"""
import copy, datetime, json, os, sys, unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "pipeline"))
import validate as V  # noqa: E402

TODAY = datetime.date(2026, 12, 8)
BASE = {"c": "Visible", "p": "Visible", "net": "V", "t": [25, 50, 75, 100, 125], "tax": True, "fee": 0, "act": 0,
        "u": "https://www.visible.com/plans", "cov": "https://www.visible.com/coverage-map", "n": "x",
        "src": "https://www.visible.com/plans", "checked": "2026-12-08"}
ATT = {"c": "AT&T", "p": "Unlimited Value 2.0", "net": "A", "t": [50, 90, 105, 120, 150], "tax": False, "fee": 4.99, "act": 35,
       "u": "https://www.att.com/", "cov": "https://www.att.com/", "n": "x", "src": "https://www.att.com/", "checked": "2026-12-08"}
PAYOFF = {"name": "Keep & Switch", "per_line": 800, "max_lines": 4, "min_lines": 1, "per_account": None, "form": "card",
          "terms": "t", "new_accounts_only": True, "src": ["https://www.t-mobile.com/x"], "checked": "2026-12-08"}


def plan(**kw):
    p = copy.deepcopy(BASE)
    for k, v in kw.items():
        if v is None and k.startswith("_del_"): p.pop(k[5:], None)
        else: p[k] = v
    return p


def errors(*plans, att=None):
    R = V.Report(quiet=True)
    V.check_plans(R, {"checked": "2026-12-08", "plans": list(plans), "att": att or [copy.deepcopy(ATT)]}, TODAY)
    return [(c, m) for lvl, s, c, m, x in R.items if lvl == "error"]


def codes(*plans, **kw):
    return {c for c, m in errors(*plans, **kw)}


class Labels(unittest.TestCase):
    def test_plain_alternative_ok(self):
        self.assertEqual(errors(plan()), [])

    def test_att_network_needs_via(self):
        self.assertIn("plan-via", codes(plan(c="Boost Mobile", net="A")))

    def test_att_network_labelled_ok(self):
        self.assertEqual(errors(plan(c="Boost Mobile", net="A", owned_by="EchoStar", via="Runs on AT&T's network.",
                                     via_src="https://www.sec.gov/x")), [])

    def test_via_must_name_att_and_have_source(self):
        self.assertIn("plan-via", codes(plan(c="Boost Mobile", net="A", via="Runs on a big network.", via_src="https://x.com/")))
        self.assertIn("plan-via", codes(plan(c="Boost Mobile", net="A", via="Runs on AT&T's network.")))

    def test_cricket_must_be_owned_by_att(self):
        lab = dict(net="A", via="Uses AT&T's network.", via_src="https://www.cricketwireless.com/privacy")
        self.assertIn("plan-own", codes(plan(c="Cricket Wireless", **lab)))
        self.assertIn("plan-own", codes(plan(c="Cricket Wireless", owned_by="AT&T", **lab)))  # via must say owned
        ok = plan(c="Cricket Wireless", owned_by="AT&T", net="A", via="Owned by AT&T. Uses AT&T's network.",
                  via_src="https://www.cricketwireless.com/privacy")
        self.assertEqual(errors(ok), [])

    def test_mixed_network_with_att_rejected(self):
        self.assertIn("plan-net", codes(plan(c="US Mobile", net="AVT", via="Dark Star uses AT&T.", via_src="https://x.com/")))

    def test_via_only_for_att_network(self):
        self.assertIn("plan-via", codes(plan(via="Runs on AT&T's network.", via_src="https://x.com/")))

    def test_att_group_still_net_a_and_unlabelled(self):
        bad = copy.deepcopy(ATT); bad["net"] = "V"
        self.assertIn("plan-net", codes(plan(), att=[bad]))
        lab = copy.deepcopy(ATT); lab["owned_by"] = "AT&T"
        self.assertIn("plan-own", codes(plan(), att=[lab]))

    def test_boost_letter_retired(self):
        self.assertIn("plan-net", codes(plan(c="Boost Mobile", net="B")))

    def test_unknown_fees_need_flag_and_note(self):
        self.assertIn("plan-fee", codes(plan(fee=None)))
        self.assertIn("plan-fee", codes(plan(fee=None, flag=1)))
        self.assertEqual(errors(plan(fee=None, act=None, flag=1, n="Taxes and fees extra (amounts unconfirmed).")), [])


class Payoff(unittest.TestCase):
    def test_valid_payoff_with_kp(self):
        self.assertEqual(errors(plan(c="T-Mobile", payoff=copy.deepcopy(PAYOFF), kp=800)), [])

    def test_kp_without_payoff(self):
        self.assertIn("plan-kp", codes(plan(kp=800)))

    def test_kp_must_mirror_per_line(self):
        self.assertIn("plan-kp", codes(plan(payoff=copy.deepcopy(PAYOFF), kp=650)))

    def test_kp_forbidden_when_min_lines_above_one(self):
        po = dict(PAYOFF, per_line=500, max_lines=5, min_lines=2, per_account=2500)
        self.assertEqual(errors(plan(payoff=po)), [])
        self.assertIn("plan-kp", codes(plan(payoff=po, kp=500)))

    def test_per_account_bounds(self):
        self.assertIn("plan-payoff", codes(plan(payoff=dict(PAYOFF, per_account=4000))))
        self.assertIn("plan-payoff", codes(plan(payoff=dict(PAYOFF, per_account=100))))

    def test_line_fields(self):
        self.assertIn("plan-payoff", codes(plan(payoff=dict(PAYOFF, max_lines=0))))
        self.assertIn("plan-payoff", codes(plan(payoff=dict(PAYOFF, min_lines=5))))
        self.assertIn("plan-payoff", codes(plan(payoff=dict(PAYOFF, max_lines=2.5))))
        self.assertIn("plan-payoff", codes(plan(payoff={k: v for k, v in PAYOFF.items() if k != "max_lines"})))

    def test_sources_and_dates(self):
        self.assertIn("plan-payoff", codes(plan(payoff=dict(PAYOFF, src="https://x.com/"))))
        self.assertIn("plan-payoff", codes(plan(payoff=dict(PAYOFF, src=["http://x.com/"]))))
        self.assertIn("plan-payoff", codes(plan(payoff=dict(PAYOFF, checked="Dec 2026"))))

    def test_no_payoff_on_att_plans(self):
        a = copy.deepcopy(ATT); a["payoff"] = copy.deepcopy(PAYOFF)
        self.assertIn("plan-payoff", codes(plan(), att=[a]))


class RealData(unittest.TestCase):
    def test_repo_plans_pass(self):
        with open(os.path.join(ROOT, "data", "plans.json")) as f: d = json.load(f)
        self.assertEqual(errors(*d["plans"], att=d["att"]), [])
        for p in d["plans"]:
            if "cricket" in p["c"].lower():
                self.assertEqual(p.get("owned_by"), "AT&T")

    def test_repo_research_pass(self):
        R = V.Report(quiet=True)
        V.check_research(R, ROOT, TODAY)
        self.assertEqual([x for x in R.items if x[0] == "error"], [])


if __name__ == "__main__":
    unittest.main(verbosity=1)
