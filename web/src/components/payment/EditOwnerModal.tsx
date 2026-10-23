import { useEffect, useState } from "react";
import { CreateNewModal } from "../CreateNewModal";
import dayjs from "dayjs";
import { toast } from "react-toastify";
import {api, getToken} from "../../lib/axios";
import { AxiosError } from "axios";

interface EditOwnerModalProps {
  onClose: () => void;
  onSubmit: (values: any) => void;
  open: boolean;
  owner: { id: number},

}

export const EditOwnerModal = ({
  open,
  onClose,
  onSubmit,
  owner
}: EditOwnerModalProps) => {

  const [id, setId] = useState(owner.id)
  const [loading, setLoading] = useState(true)
  const [name, setName] = useState(null)
  const [phoneOne, setPhoneOne] = useState(null)
  const [secondOwner, setSecondOwner] = useState(null)
  const [phoneTwo, setPhoneTwo] = useState(null)
  const [email, setEmail] = useState(null)
  const [address, setAddress] = useState(null)
  const [type, setType] = useState(null)
  const [notes, setNotes] = useState(null)

  useEffect(() => {
    callInit()
  }, [])
  
  function callInit() {
    setLoading(true)
    api.get('owners/edit', {
      params: {
        id: id,
      },
      headers: {
        Authorization: getToken()
      }
    }).then(response => {
      var listResponde = JSON.parse(JSON.stringify(response.data))
      console.log(listResponde)
      setName(listResponde.name)
      setPhoneOne(listResponde.phoneOne)
      setSecondOwner(listResponde.secondOwner)
      setPhoneTwo(listResponde.phoneTwo)
      setNotes(listResponde.notes)
      setType(listResponde.type)
      setEmail(listResponde.emailAddress)
      setAddress(listResponde.address)
      setLoading(false)
    }).catch((err: AxiosError) => {
      const data = err.response?.data as { message: string }
      toast.error(`${data.message || err.message}`, { position: "top-center", autoClose: 5000, })
      setLoading(false)
    })
  }

  return (
    <>
      {loading != true ?
      <CreateNewModal
        key={"EditOwnerModal"}
        columns={[
          {
            accessorKey: 'id',
            label: 'id',
            name: '',
            type: "number",
            value: id,
            noEdit: true,
            noShow: true,
            gridXS: 12, gridMS: 6,
          },
          {
            accessorKey: 'name',
            label: 'Name',
            name: '',
            type: "text",
            value: name,
            setValue: (value) => setName(value),
            gridXS: 12, gridMS: 6,
          },
          {
            accessorKey: 'phoneOne',
            label: 'Phone',
            name: '',
            type: "text",
            value: phoneOne,
            setValue: (value) => setPhoneOne(value),
            gridXS: 12, gridMS: 6,
          },
          {
            accessorKey: 'secondOwner',
            label: 'Second Owner',
            name: '',
            type: "text",
            value: secondOwner,
            setValue: (value) => setSecondOwner(value),
            gridXS: 12, gridMS: 6,
          },
          {
            accessorKey: 'phoneTwo',
            label: 'Phone Two',
            name: '',
            type: "text",
            value: phoneTwo,
            setValue: (value) => setPhoneTwo(value),
            gridXS: 12, gridMS: 6,
          },
          {
            accessorKey: 'emailAddress',
            label: 'Email',
            name: '',
            type: "text",
            value: email,
            setValue: (value) => setEmail(value),
            gridXS: 12, gridMS: 6,
          },
          {
            accessorKey: 'address',
            label: 'Address',
            name: '',
            type: "text",
            value: address,
            setValue: (value) => setAddress(value),
            gridXS: 12, gridMS: 6,
          },
          {
            accessorKey: 'notes',
            label: 'Notes',
            name: '',
            type: "text",
            value: notes,
            setValue: (value) => setNotes(value),
            gridXS: 12, gridMS: 10,
          },
          {
            accessorKey: 'type',
            label: 'Type',
            name: '',
            type: "text",
            value: type,
            setValue: (value) => setType(value),
            gridXS: 12, gridMS: 2,
          },
        
      ]}
        open={open}
        onClose={() => onClose()}
        onSubmit={(values) => onSubmit(values)}
        grid={true}
        title="Edit Owner"
      /> : null}
    </>
  )
}