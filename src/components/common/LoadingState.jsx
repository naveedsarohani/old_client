const LoadingState = ({ minHeight = "400px", size = "h-12 w-12" }) => {
    return (
        <div className={`flex items-center justify-center w-full h-full`} style={{ minHeight }}>
            <div className={`animate-spin rounded-full ${size} border-t-2 border-b-2 border-[#40407B]`}></div>
        </div>
    )
}

export default LoadingState;