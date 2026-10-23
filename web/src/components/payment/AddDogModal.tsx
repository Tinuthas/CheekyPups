import { useEffect, useState } from "react";
import { CreateNewModal } from "../CreateNewModal";
import dayjs from "dayjs";
import { toast } from "react-toastify";
import {api, getToken} from "../../lib/axios";
import { AxiosError } from "axios";

interface AddDogModalProps {
  onClose: () => void;
  onSubmit: (values: any) => void;
  open: boolean;
  owner: { id: number},

}

export const AddDogModal = ({
  open,
  onClose,
  onSubmit,
  owner
}: AddDogModalProps) => {

  const [id, setId] = useState(owner.id)
  const [name, setName] = useState(null)
  const [breed, setBreed] = useState(null)
  const [birthdayDate, setBirthdayDate] = useState(null)
  const [nickname, setNickname] = useState(null)
  const [gender, setGender] = useState(null)
  const [colour, setColour] = useState(null)

  useEffect(() => {
    
  }, [])
  
  

  return (
    <>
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
            required: true,
            gridXS: 12, gridMS: 6,
          },
          {
            accessorKey: 'breed',
            label: 'Breed',
            name: '',
            type: "text",
            value: breed,
            setValue: (value) => setBreed(value),
            required: true,
            gridXS: 12, gridMS: 6,
          },
          {
            accessorKey: 'birthdayDate',
            label: 'Birthday Date',
            name: '',
            type: "date",
            value: birthdayDate,
            setValue: (value) => setBirthdayDate(value),
            gridXS: 12, gridMS: 6,
          },
          {
            accessorKey: 'nickname',
            label: 'Nickname',
            name: '',
            type: "text",
            value: nickname,
            setValue: (value) => setNickname(value),
            gridXS: 12, gridMS: 6,
          },
          {
            accessorKey: 'colour',
            label: 'Colour',
            name: '',
            type: "text",
            value: colour,
            setValue: (value) => setColour(value),
            gridXS: 12, gridMS: 6,
          },
          {
            accessorKey: 'gender',
            label: 'Gender',
            name: '',
            type: "text",
            value: gender,
            setValue: (value) => setGender(value),
            gridXS: 12, gridMS: 6,
          },
          
        
      ]}
        open={open}
        onClose={() => onClose()}
        onSubmit={(values) => onSubmit(values)}
        grid={true}
        title="Add Dog"
      /> 
    </>
  )
}