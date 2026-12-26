import { useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAppDispatch,  useAppSelector } from "@/app/store/hooks";
import { fetchPlansThunk, fetchMySubscriptionThunk, createCheckoutThunk, verifyPaymentThunk, clearSubscriptionError, setSubscriptionError,markSubscriptionExpired } from "../store/subscription.slice";
import { loadRazorpayScript, RazorpaySuccessResponse } from "../utils/razorpay";
import { notify } from "@/shared/utils/notify";


export const useSubscription = () => {
    const dispatch = useAppDispatch();
   const { plans, subscription, isPremium, statusLoaded, loading, paying, error } = useAppSelector(
    (state) => state.subscription
   );

   const user = useAppSelector((state) => state.auth.user);

   const loadPlans = useCallback(() => dispatch(fetchPlansThunk()),[dispatch])
   const loadMySubscription = useCallback(() => dispatch(fetchMySubscriptionThunk()), [dispatch]);
   const markExpired = useCallback(() => dispatch(markSubscriptionExpired()),[dispatch]);
   const clearError = useCallback(() => dispatch(clearSubscriptionError()), [dispatch]);

   const subscribe = useCallback(
    async (planId: string) => {
        dispatch(clearSubscriptionError());

        const scriptLoaded = await loadRazorpayScript();
        if(!scriptLoaded || !window.Razorpay) {
            dispatch(setSubscriptionError("Could not load the payment window, Check your connection and try again"))
            return
        }

        const result = await dispatch(createCheckoutThunk(planId));
        if(!createCheckoutThunk.fulfilled.match(result)) return;

        const checkout = result.payload;

        const razorpay = new window.Razorpay({
            key: checkout.keyId,
            amount: checkout.amount,
            currency: checkout.currency,
            name: 'PregnaCare',
            description: checkout.planName,
            order_id: checkout.orderId,
            prefill: {name: user?.name, email: user?.email},
            theme: { color: "#10b981"},
            modal: {
                ondismiss: () => {
                    notify.info("Payment window closed. No charge was made.");
                },
            },
            handler: (response: RazorpaySuccessResponse) => {
                void dispatch(
                    verifyPaymentThunk({
                        razorpayOrderId: response.razorpay_order_id,
                        razorpayPaymentId: response.razorpay_payment_id,
                        razorpaySignature: response.razorpay_signature,
                    })
                ).then((verifyResult) => {
                    if (verifyPaymentThunk.fulfilled.match(verifyResult)) {
                        notify.success("Premium subscription activated!");
                    }
                });
            }
        });

        razorpay.on('payment.failed',(response) => {
            dispatch(setSubscriptionError(response.error.description || "Payment failed. Please try again"))
        });
        razorpay.open();
    },
    [dispatch, user?.name, user?.email]
   );

   return {
    plans,
    subscription,
    isPremium,
    statusLoaded,
    loading,
    paying,
    error,
    loadPlans,
    loadMySubscription,
    markExpired,
    clearError,
    subscribe
   };

};


export const useSubscriptionBootstrap = () => {
    const navigate = useNavigate();
    const {statusLoaded, loadMySubscription, markExpired} = useSubscription();

    useEffect(() => {
        if(!statusLoaded) {
            void loadMySubscription()
        }
    }, [statusLoaded, loadMySubscription])

    useEffect(() => {
        const onSubscriptionRequired = () => {
            markExpired();
            navigate('/dashboard/subscription');
        };
       window.addEventListener('subscription:required', onSubscriptionRequired);

    return () => window.removeEventListener(
        'subscription:required',
        onSubscriptionRequired
    );
        },[markExpired,navigate])
}