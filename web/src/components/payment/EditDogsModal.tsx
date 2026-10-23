import { useEffect, useState } from "react";
import { CreateNewModal } from "../CreateNewModal";
import dayjs from "dayjs";
import { toast } from "react-toastify";
import {api, getToken} from "../../lib/axios";
import { AxiosError } from "axios";

interface EditDogsModalProps {
  onClose: () => void;
  onSubmit: (values: any) => void;
  open: boolean;
  owner: { id: number, phoneNumber: string},

}

export const EditDogsModal = ({
  open,
  onClose,
  onSubmit,
  owner
}: EditDogsModalProps) => {

  const [id, setId] = useState(owner.id)
  const [loading, setLoading] = useState(true)
  const [valueListDogs, setValueListDogs] = useState<any[]>([])
  const [inputValue, setInputValue] = useState(owner.phoneNumber)
  
  const [name, setName] = useState(null)
  const [breed, setBreed] = useState(null)
  const [birthdayDate, setBirthdayDate] = useState(null)
  const [nickname, setNickname] = useState(null)
  const [gender, setGender] = useState(null)
  const [colour, setColour] = useState(null)

  useEffect(() => {
    
  }, [])

  
    function removeItemArrayDogs(newList:any, key: any) {
      var index: number = newList.findIndex((i: any) => i.element.id === key.id);
  
      if (index > -1) {
        newList.splice(index, 1);
      }
      setValueListDogs(newList)
    }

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
            accessorKey: 'searchBooking',
            label: 'Search Owner/Phone/Dog',
            name: 'Search Owner/Phone/Dog',
            type: "select",
            required: true,
            value: inputValue,
            getDataSelect: (inputValue: string) => new Promise<any[]>((resolve, reject) => {
              api.get('booking/select', { params: { name: inputValue }, headers: { Authorization: getToken() } }).then(response => {
                var data = response.data
                var listData: any[] = []
                data.forEach((element: any) => {
                  listData.push({ element: element, value: element.id, label: `${element.Owner.name} - ${element.Owner.phoneOne} - ${element.name} - ${element.breed}${element.Owner.type != null && element.Owner.type.toUpperCase().includes('D') ? ' - DC':''}` })
                });
                resolve(listData)
              }).catch((err: AxiosError) => {
                const data = err.response?.data as { message: string }
                toast.error(`${data.message || err.message}`, { position: "top-center", autoClose: 5000, })
                throw new Error(`${data.message || err.response?.data || err.message}`);
              })
            }),
            setValue: (value) => {
              var dogs = value.element.Owner.dogs
              var listDogs: { value: any; label: string; element: any; }[] = []
              dogs.forEach((dog:any) => {
                listDogs.push({value: dog.id, label: `${dog.name} - ${dog.breed}`, element: dog})
              });
              console.log(listDogs)
              removeItemArrayDogs(listDogs, value.element)
            },
            gridXS: 12, gridMS: 12,
          },
          {
            accessorKey: 'searchSecondDog',
            label: 'Search Second Dog',
            name: 'Search Second Dog',
            type: "select",
            required: true,
            //noShow: valueListDogs.length == 0,
            getDataSelect: (inputValue: string) => new Promise<any[]>((resolve, reject) => {
              resolve(valueListDogs)
            }),
            setValue: (value) => {
              //Search dog
              removeItemArrayDogs(valueListDogs, value.element)
            },
            gridXS: 12, gridMS: 12,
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
          }
        
      ]}
        open={open}
        onClose={() => onClose()}
        onSubmit={(values) => onSubmit(values)}
        grid={true}
        title="Edit Dog"
      /> 
    </>
  )
}