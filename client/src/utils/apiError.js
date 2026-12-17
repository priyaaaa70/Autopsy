// The message to show for a failed API request. A 422 carries the useful
// detail in `errors` ([{ password: "Password must contain..." }]), while its
// `message` is only "Validation Error: Data not valid", so field messages
// win when there are any.
export const getErrorMessage = (error, fallback) => {
    const data = error.response?.data;
    const fieldMessages = (Array.isArray(data?.errors) ? data.errors : [])
        .flatMap((e) => (e && typeof e === "object" ? Object.values(e) : []))
        .filter((m) => typeof m === "string");

    if (fieldMessages.length > 0) return fieldMessages.join(". ");
    return data?.message || fallback;
};
