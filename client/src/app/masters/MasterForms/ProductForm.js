import useFormikHook from "@/app/core-components/CustomHook";
import * as Yup from "yup";
import { InputField } from "@/app/core-components/CoreElements";
import Main_Api from "@/app/Auth_Interceptor/MainApi";
import { useEffect, useState } from "react";

function ProductForm() {
    const [boardList, setBoardList] = useState([])
    const [editingId, setEditingId] = useState(null)
    const [busyId, setBusyId] = useState(null)
    const [apiError, setApiError] = useState("")

    const getBoards = async () => {
        try {
            const response = await Main_Api.get("boards/")
            setBoardList(response.data)
        } catch (error) {
            console.error("Error loading boards:", error)
            setApiError("Could not load board types.")
        }
    }

    useEffect(() => {
        getBoards()
    }, [])

    const initialValues = {
        board_type: "",
    }
    const validation = Yup.object().shape({
        board_type: Yup.string()
            .trim()
            .required("*This field is required")
            .max(100, "*Maximum 100 characters"),
    });

    const formik = useFormikHook({
        initialValues: initialValues,
        validationSchema: validation,
        onSubmit: (values, { resetForm }) => {
            return handleSubmit({ values, resetForm });
        },
    });

    const handleSubmit = async ({ values, resetForm }) => {
        setApiError("")
        const payload = { board_type: values.board_type.trim() }
        try {
            if (editingId !== null) {
                const response = await Main_Api.put(`boards/${editingId}`, payload)
                setBoardList((prev) =>
                    prev.map((item) => (item.id === editingId ? response.data : item))
                )
                setEditingId(null)
            } else {
                const response = await Main_Api.post("boards/", payload)
                setBoardList((prev) => [...prev, response.data])
            }
            resetForm()
        } catch (error) {
            console.error("Error saving board:", error)
            const message =
                error.response?.data?.detail?.message ||
                error.response?.data?.detail ||
                "Something went wrong. Please try again.";
            alert(message)
            setApiError("Could not save the board type.")
        }finally {
            formik.setSubmitting(false);
        }   
    }

    const handleEdit = (board) => {
        setApiError("")
        setEditingId(board.id)
        formik.setTouched({}, false)
        formik.setValues({ board_type: board.board_type ?? "" })
    }

    const handleCancel = () => {
        setEditingId(null)
        formik.resetForm()
    }

    const handleDelete = async (board) => {
        if (!window.confirm(`Delete "${board.board_type}"?`)) return
        setApiError("")
        setBusyId(board.id)
        try {
            await Main_Api.delete(`boards/${board.id}`)
            setBoardList((prev) => prev.filter((item) => item.id !== board.id))
            if (board.id === editingId) handleCancel()
        } catch (error) {
            const message =
                error.response?.data?.detail?.message ||
                error.response?.data?.detail ||
                "Something went wrong. Please try again.";
            alert(message)
            setApiError(error.response?.data?.detail || "Could not delete the board type.")
        } finally {
            setBusyId(null)
        }
    }

    return (
        <>
            <form className="card row" style={{ alignItems: "flex-start" }} onSubmit={formik.handleSubmit} noValidate>
                <InputField label="Board Type *" error={
                    formik.touched.board_type &&
                    formik.errors.board_type
                } >
                    <input
                        name="board_type"
                        maxLength={100}
                        value={formik.values.board_type}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        placeholder='e.g. "Flex Board"'
                        className={
                            formik.touched.board_type &&
                                formik.errors.board_type
                                ? "input-error"
                                : ""
                        }
                        
                    />
                </InputField>
                <button type="submit" disabled={formik.isSubmitting} style={{ marginTop: 21 }}>
                    {editingId !== null ? "Update" : "Add"}
                </button>
                {editingId !== null && (
                    <button type="button" className="secondary" onClick={handleCancel} style={{ marginTop: 21 }}>
                        Cancel
                    </button>
                )}
            </form>
            <div className="card scroll">
                <table>
                    <thead><tr><th>Board Type</th><th /></tr></thead>
                    <tbody>
                        {boardList.map((board) => (
                            <tr key={board.id}>
                                <td>{board.board_type}</td>
                                <td className="num">
                                    <button type="button" className="secondary" disabled={busyId === board.id} onClick={() => handleEdit(board)}>Edit</button>{" "}
                                    <button type="button" className="secondary" disabled={busyId === board.id} onClick={() => handleDelete(board)}>Delete</button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {boardList.length === 0 && <p className="muted">Nothing added yet.</p>}
            </div>
        </>
    )
}

export default ProductForm