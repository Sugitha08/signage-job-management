export function InputField({ label, children, error }) {
    return (
        <div className="field">
            <span>{label}</span>
            {children}
            {error && (
                <span className="error">
                    {error}
                </span>
            )}
        </div>
    );
}