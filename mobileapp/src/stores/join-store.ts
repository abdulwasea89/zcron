import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { createStorage } from "./storage";

const storage = createStorage("join");

interface JoinState {
  orgCode: string;
  orgName: string;
  orgId: string;
  email: string;
  verifiedAt: string | null;
  memberId: string | null;
  signupToken: string | null;
  selectedPlanId: string | null;
  referralCode: string;
}

interface JoinActions {
  setOrg: (orgCode: string, orgName: string, orgId: string) => void;
  setEmail: (email: string) => void;
  setVerified: () => void;
  setMemberId: (id: string) => void;
  setSignupToken: (token: string | null) => void;
  setSelectedPlan: (planId: string) => void;
  setReferralCode: (code: string) => void;
  reset: () => void;
}

export const useJoinStore = create<JoinState & JoinActions>()(
  persist(
    (set) => ({
      orgCode: "",
      orgName: "",
      orgId: "",
      email: "",
      verifiedAt: null,
      memberId: null,
      signupToken: null,
      selectedPlanId: null,
      referralCode: "",

      setOrg: (orgCode, orgName, orgId) => set({ orgCode, orgName, orgId, signupToken: null }),
      setEmail: (email) => set({ email, signupToken: null }),
      setVerified: () => set({ verifiedAt: new Date().toISOString() }),
      setMemberId: (memberId) => set({ memberId }),
      setSignupToken: (signupToken) => set({ signupToken }),
      setSelectedPlan: (selectedPlanId) => set({ selectedPlanId }),
      setReferralCode: (referralCode) => set({ referralCode }),
      reset: () =>
        set({
          orgCode: "",
          orgName: "",
          orgId: "",
          email: "",
          verifiedAt: null,
          memberId: null,
          signupToken: null,
          selectedPlanId: null,
          referralCode: "",
        }),
    }),
    {
      name: "join-storage",
      storage: createJSONStorage(() => storage),
      partialize: (state) => ({
        orgCode: state.orgCode,
        orgName: state.orgName,
        orgId: state.orgId,
        email: state.email,
        verifiedAt: state.verifiedAt,
        memberId: state.memberId,
        selectedPlanId: state.selectedPlanId,
        referralCode: state.referralCode,
      }),
    },
  ),
);
