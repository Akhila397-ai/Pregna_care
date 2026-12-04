import axiosInstance from "@/shared/api/axiosInstance";

class PushNotificationService {
 async subscribe(subscription: PushSubscription) {
  return axiosInstance.post(
    "/schedule/push/subscribe",
    {
      subscription: subscription.toJSON(),
    }
  );
}

  async unsubscribe(endpoint: string) {
    return axiosInstance.delete(
      "/schedule/push/unsubscribe",
      {
        data: { endpoint },
      }
    );
  }

  async getPermission() {
    return Notification.permission;
  }
}

export const pushNotificationService =
  new PushNotificationService();