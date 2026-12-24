-- INV-001 r1. Abstract the ledger as a list of committed requests, newest first.
structure Request where
  id : Nat
  alice : Bool
  grantG : Bool
  debit : Bool
  targetA : Bool
  amount : Nat

structure Authority where
  tick : Nat
  revoked : Bool
  online : Bool
  verified : Bool

structure State where
  auth : Authority
  remaining : Nat
  rows : List Request

def authorized (s : State) (r : Request) : Prop :=
  (r.alice = true ∧ r.grantG = true ∧ r.debit = true ∧ r.targetA = true ∧ r.amount = 6) ∧
  (10 ≤ s.auth.tick ∧ s.auth.tick < 20 ∧ s.auth.revoked = false) ∧
  (s.auth.online = true ∧ s.auth.verified = true) ∧
  r.id ∉ s.rows.map Request.id ∧ r.amount ≤ s.remaining

def gate (s : State) (r : Request) : Bool :=
  r.alice && r.grantG && r.debit && r.targetA && r.amount == 6 &&
  decide (10 ≤ s.auth.tick) && decide (s.auth.tick < 20) && !s.auth.revoked &&
  s.auth.online && s.auth.verified && !(s.rows.map Request.id).contains r.id &&
  decide (r.amount ≤ s.remaining)

theorem gate_sound (s : State) (r : Request) (h : gate s r = true) :
    authorized s r := by
  simp [gate, and_assoc] at h
  simpa [authorized, and_assoc] using h

inductive Step : State → State → Prop where
  | admin (s : State) (a : Authority) : Step s {s with auth := a}
  | submit (s : State) (r : Request) : Step s
      (if gate s r then {s with remaining := s.remaining - r.amount, rows := r :: s.rows}
       else s)

-- Stronger than restricting the initial state to reachable states.
theorem inv001 (s t : State) (r : Request) (step : Step s t)
    (effect : t.rows = r :: s.rows) :
    authorized s r ∧ t.remaining + r.amount = s.remaining := by
  cases step with
  | admin => simp at effect
  | submit q =>
    by_cases h : gate s q = true
    · simp [h] at effect
      subst q
      have ok := gate_sound s r h
      simp [h, ok, Nat.sub_add_cancel ok.2.2.2.2]
    · simp [h] at effect

example : gate ⟨⟨10,false,true,true⟩,10,[]⟩ ⟨0,true,true,true,true,6⟩ = true := by decide
#print axioms inv001
