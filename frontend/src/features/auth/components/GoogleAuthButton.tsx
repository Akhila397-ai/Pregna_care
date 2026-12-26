import { GoogleLogin } from "@react-oauth/google";
import { notify } from "@/shared/utils/notify";

interface GoogleAuthButtonProps {
    onCredentialRecieved: (idToken: string) => void;
}

const GoogleAuthButton = ({
    onCredentialRecieved,
}: GoogleAuthButtonProps) => {
    const handleSuccess = (response: { credential?: string}) => {
        if(!response.credential){
            notify.error("Google sign-in did not return credentials. Please try again.");
            return;
        }

        onCredentialRecieved(response.credential);
    };

    const handleError = () => {
        notify.error("Google sign-in failed. Please try again.");
    };

    return (
        <div className="flex justify-center w-full">
            <GoogleLogin 
            onSuccess={handleSuccess}
            onError={handleError}
            theme="outline"
            size='large'
            text='continue_with'
            shape="rectangular"
            width="320"
            />
        </div>
    )
}


export default GoogleAuthButton;