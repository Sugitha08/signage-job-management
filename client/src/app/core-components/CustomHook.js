import { useFormik } from "formik";

export default function useFormikHook({
    initialValues,
    validationSchema,
    onSubmit
}) {
    const formik = useFormik({
        initialValues,
        validationSchema: validationSchema,
        onSubmit: (values,  helpers ) => {
            onSubmit(values, helpers );
        }
    });

    return formik;
}