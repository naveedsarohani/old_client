const InputError = ({ error }) => (
    error ? <p className="mt-1 text-xs text-red-500 font-medium">{error}</p> : null
);

export default InputError;