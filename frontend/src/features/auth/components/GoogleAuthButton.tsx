import { GoogleLogin } from "@react-oauth/google";

interface GoogleAuthButtonProps {
    onCredentialRecieved: (idToken: string) => void;
}

const GoogleAuthButton = ({
    onCredentialRecieved,
}: GoogleAuthButtonProps) => {
    const handleSuccess = (response: { credential?: string}) => {
        if(!response.credential){
            console.error('Google ID was not recieved');
            return
        }

        onCredentialRecieved(response.credential)
    };

    const handleError = () => {
        console.error('Google authentication failed')
    }

    return (
        <div className="flex justify-centre w-full">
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