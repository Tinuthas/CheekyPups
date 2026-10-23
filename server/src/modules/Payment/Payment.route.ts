import { Decimal } from "@prisma/client/runtime";
import dayjs from "dayjs";
import { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { prisma } from "../../lib/prisma";
import { $ref, ChangingLastTillInput, CreateNewTillInput, CreatePaymentOwnerAllInput, CreatePaymentOwnerExtractInput, PaidOwnerInput, PayOwnerInput, TotalOwnerInput, UpdatePaymentInput } from "./Payment.schema";

export async function paymentRoutes(app: FastifyInstance) {

  app.post('/', {
    schema: {
      body: $ref('createPayBody'),
    },
    preHandler: [app.authenticate]
  }, ownerPayHandle)

  app.put('/', {
    schema: {
      body: $ref('updatePaymentBody'),
      querystring: $ref('updatePaymentId'),
    },
    preHandler: [app.authenticate]
  }, updatePaymentHandle)

  app.get('/', {
    schema: {
      querystring: $ref('statusDone'),
    },
    preHandler: [app.authenticate]
  }, getAllPayments)

  app.get('/extracts', {
    schema: {
      querystring: $ref('statusDoneExtracts'),
    },
    preHandler: [app.authenticate]
  }, getAllExtractByOwner)

  app.get('/total', {
    preHandler: [app.authenticate]
  }, getTotalHandle)

  app.post('/pay', {
    schema: {
      body: $ref('createPayBody'),
      response: { 200: $ref('payResponseSchema') }
    },
    preHandler: [app.authenticate]
  }, ownerPayHandle)

  app.put('/paid', {
    schema: {
      body: $ref('createPayPaidBody'),
      querystring: $ref('updatePaymentId'),
    },
    preHandler: [app.authenticate]
  }, updatePaymentPaidHandle)

  app.delete('/', {
    schema: {
      params: {
        id: { type: 'number' },
      },
    }
  }, deletePaymentHandle)

  app.post('/owner', {
    schema: {
      body: $ref('createPaymentOwnerAll'),
    },
    preHandler: [app.authenticate]
  }, ownerPayingAllHandle)

  app.post('/owner/extract', {
    schema: {
      body: $ref('createPaymentOwnerExtract'),
    },
    preHandler: [app.authenticate]
  }, ownerExtractPayingAllHandle)

  app.get('/till', {
    preHandler: [app.authenticate]
  }, getLastTillChangesHandle)

  app.post('/till', {
    schema: {
      body: $ref('createTillNewDate'),
    },
    preHandler: [app.authenticate]
  }, creatingNewTillChangeHandle)

  app.post('/till/error', {
    schema: {
      body: $ref('changingLastTill'),
    },
    preHandler: [app.authenticate]
  }, changingNewTillChangeHandle)

  app.get('/previous', {
    schema: {
      querystring: $ref('previousInfo'),
    },
    preHandler: [app.authenticate]
  }, getLastPreviousPaymentHandle)

}

async function getAllPayments(request: FastifyRequest<{ Querystring: { all: boolean, done: boolean, startDate: string, endDate: string } }>, reply: FastifyReply) {
  try {
    const { all, done, startDate, endDate } = request.query
    const parsedDateStart = dayjs(startDate).toISOString()
    const parsedDateEnd = dayjs(endDate).toISOString()
    if (all) {
      return await getAllExtractsRole(parsedDateStart, parsedDateEnd)
    } else if (done) {
      return await getAllExtractsByDoneDate(done, parsedDateStart, parsedDateEnd)
    } else {
      return await getAllExtractsByDone(done)
    }
  } catch (err) {
    reply.code(400).send('Error in get payments')
  }
}

async function getAllExtractsRole(startDate: string, endDate: string) {
  const pays = await prisma.extract.groupBy({
    by: ['ownerId'],
    where: {
      date: {
        lte: endDate,
        gte: startDate
      }
    },
    _count: {
      id: true,
    },
    _sum: {
      value: true,
      paidValue: true,
      totalValue: true
    },
  })

  return await filterAllExtracts(pays)
}

async function getAllExtractsByDone(done: boolean) {

  const pays = await prisma.extract.groupBy({
    by: ['ownerId'],
    where: {
      done,
    },
    _count: {
      id: true,
    },
    _sum: {
      value: true,
      paidValue: true,
      totalValue: true
    },
  })

  return await filterAllExtracts(pays)
}

async function getAllExtractsByDoneDate(done: boolean, startDate: string, endDate: string) {

  const pays = await prisma.extract.groupBy({
    by: ['ownerId'],
    where: {
      done,
      date: {
        lte: endDate,
        gte: startDate
      }
    },
    _count: {
      id: true,
    },
    _sum: {
      value: true,
      paidValue: true,
      totalValue: true
    },
  })

  return await filterAllExtracts(pays)
}

async function filterAllExtracts(pays: any[]) {
  let ids = pays.map((obj) => obj.ownerId);

  const payments = await prisma.owner.findMany({
    where: {
      id: {
        in: ids,
      },
    },
    include: {
      dogs: {
        select: {
          name: true,
          nickname: true
        }
      }
    }
  })

  var listPayments: { id: number; name: string; dogsName: string, extracts: number; value: Decimal | null; paidValue: Decimal | null; totalValue: Decimal | null; type: string | null; }[] = []
  payments.forEach((element, index) => {
    const pay = pays.find(p => p.ownerId === element.id) ?? null;
    if (pay != null) {
      listPayments.push({
        id: element.id,
        name: element.name,
        dogsName: element.dogs.map(dog => dog.nickname != undefined && dog.nickname != null && dog.nickname.trim() != "" ? dog.nickname : dog.name).join(' - '),
        extracts: pay._count.id,
        value: pay._sum.value,
        paidValue: pay._sum.paidValue,
        totalValue: pay._sum.totalValue,
        type: element.type,
      })
    }
  })
  return listPayments
}

async function getAllExtractByOwner(request: FastifyRequest<{ Querystring: { id: number, all: boolean, done: boolean, startDate: string, endDate: string } }>, reply: FastifyReply) {
  try {
    const { id, all, done, startDate, endDate } = request.query
    const parsedDateStart = dayjs(startDate).toISOString()
    const parsedDateEnd = dayjs(endDate).toISOString()
    if (all) {
      return await getAllExtractByOwnerAll(id, parsedDateStart, parsedDateEnd)
    } else if (done) {
      return await getAllExtractByOwnerDoneDate(done, id, parsedDateStart, parsedDateEnd)
    } else {
      return await getAllExtractByOwnerDone(done, id)
    }

  } catch (err) {
    reply.code(400).send('Error in get extracts from the owner')
  }
}

async function getAllExtractByOwnerAll(id: number, startDate: string, endDate: string) {
  const extracts = await prisma.extract.findMany({
    take: 100,
    where: {
      ownerId: Number(id),
      date: {
        lte: endDate,
        gte: startDate
      }
    },
    orderBy: {
      id: 'desc'
    },
    select: {
      id: true,
      description: true,
      value: true,
      date: true,
      attendanceId: true,
      paidValue: true,
      totalValue: true,
      done: true,
      type: true,
      attendance: {
        select: {
          dog: {
            select: {
              name: true,
            }
          }
        }
      },
      booking: {
        select: {
          dog: {
            select: {
              name: true,
            }
          }
        }
      }
    }
  })
  return await filterAllExtractByOwner(extracts, Number(id), startDate, endDate)
}

async function getAllExtractByOwnerDone(done: boolean, id: number) {
  const extracts = await prisma.extract.findMany({
    take: 100,
    where: {
      ownerId: Number(id),
      done,
    },
    orderBy: {
      id: 'desc'
    },
    select: {
      id: true,
      description: true,
      value: true,
      date: true,
      attendanceId: true,
      paidValue: true,
      totalValue: true,
      done: true,
      type: true,
      attendance: {
        select: {
          dog: {
            select: {
              name: true,
            }
          }
        }
      },
      booking: {
        select: {
          dog: {
            select: {
              name: true,
            }
          }
        }
      }
    }
  })
  return await filterAllExtractByOwner(extracts, Number(id))
}

async function getAllExtractByOwnerDoneDate(done: boolean, id: number, startDate: string, endDate: string) {
  const extracts = await prisma.extract.findMany({
    take: 100,
    where: {
      ownerId: Number(id),
      done,
      date: {
        lte: endDate,
        gte: startDate
      }
    },
    orderBy: {
      id: 'desc'
    },
    select: {
      id: true,
      description: true,
      value: true,
      date: true,
      attendanceId: true,
      paidValue: true,
      totalValue: true,
      done: true,
      type: true,
      attendance: {
        select: {
          dog: {
            select: {
              name: true,
            }
          }
        }
      },
      booking: {
        select: {
          dog: {
            select: {
              name: true,
            }
          }
        }
      }
    }
  })

  return await filterAllExtractByOwner(extracts, Number(id), startDate, endDate)
}

async function filterAllExtractByOwner(extracts: any[], ownerId: number, startDate?: string, endDate?: string) {
  const filterExtracts = extracts.map(({ id, description, value, date, attendanceId, paidValue, totalValue, done, type, attendance, booking, }) => ({
    id,
    description,
    value,
    date: date,
    attendanceId,
    paidValue,
    totalValue,
    done,
    type,
    dogName: attendance != null ? attendance.dog.name : booking != null ? booking.dog.name : ""
  }));

  const ownerInfo = await prisma.owner.findUnique({
    where: { id: ownerId },
    include: {
      dogs: true
    }
  })

  const bookings = await prisma.booking.findMany({
    take: 30,
    where: {
      dog: {
        ownerId: ownerId
      }
    },
    orderBy: {
      dayBooking: {
        date: 'desc'
      }
    },
    select: {
      id: true,
      time: true,
      status: true,
      notes: true,
      dateUpdated: true,
      dog: {
        select: {
          name: true,
          breed: true
        }
      },
      extract: {
        select: {
          value: true,
        }
      }
    },
  })

  const filterBookings = bookings.map(({ id, time, status, dog, notes, extract, dateUpdated }) => ({
    id,
    date: dayjs(time),
    dogName: dog != null ? dog.name : "",
    status: status,
    notes: notes,
    dateUpdated: dateUpdated != undefined && dateUpdated != null ? dayjs(dateUpdated).format('DD/MM/YYYY HH:mm') : "",
    sales: extract != null ? extract.value : ""
  }));

  var pays: any = null
  if (startDate == null || endDate || null) {
    pays = await prisma.extract.findMany({
      where: {
        ownerId: ownerId,
        done: false,
      },
      select: {
        value: true,
        attendance: {
          select: {
            typeDay: true
          }
        },
        booking: {
          select: {
            extract: {
              select: {
                value: true
              }
            }
          }
        }
      }
    })
  } else {
    pays = await prisma.extract.findMany({
      where: {
        ownerId: ownerId,
        done: false,
        date: {
          lte: endDate,
          gte: startDate
        }
      },
      select: {
        value: true,
        attendance: {
          select: {
            typeDay: true
          }
        },
        booking: {
          select: {
            extract: {
              select: {
                value: true
              }
            }
          }
        }
      }
    })
  }


  var totalPays: { owner: any; total: number | null; others: number | null; daycareTotal: number | null; grooming: number | null; fullday: number; halfday: number } | null = null
  var grooming: number = 0.0
  var daycareTotal: number = 0.0
  var fullDay = 0
  var halfDay = 0
  var others: number = 0
  var total: number = 0
  pays.forEach((element: any, index: number) => {


    total += Number(element.value)
    if (element.attendance != undefined && element.attendance != null) {
      daycareTotal += Number(element.value)
      if (element.attendance.typeDay == 'HD') {
        halfDay += 1
      } else {
        fullDay += 1
      }
    } else if (element.booking != undefined && element.booking != null) {
      grooming += Number(element.booking.extract?.value)
    } else {
      others += Number(element.value)
    }


  })

  totalPays = {
    owner: ownerInfo,
    total: total,
    others: others,
    daycareTotal: daycareTotal,
    grooming: grooming,
    fullday: fullDay,
    halfday: halfDay
  }


  var todayAttendance: any = await prisma.extract.findFirst({
    where: {
      ownerId: ownerId,
      date: {
        lte: dayjs().set('hour', 23).toISOString(),
        gte: dayjs().set('hour', 1).toISOString()
      },
      NOT: {
        attendance: null
      }
    },
    select: {
      date: true
    }
  })

  if (todayAttendance != null && todayAttendance != undefined) {
    todayAttendance = dayjs().diff(dayjs(todayAttendance.date), 'hour', true).toFixed(2)
  }

  const daycareDaysAll = await prisma.attendance.findMany({
    take: 30,
    where: {
      dog: {
        ownerId: ownerId
      }
    },
    orderBy: {
      day: {
        date: 'desc'
      }
    },
    select: {
      id: true,
      day: {
        select: {
          date: true,
        }
      },
      paid: true,
      typeDay: true,
      dog: {
        select: {
          name: true,
        }
      },
      extract: {
        select: {
          description: true,
        }
      }
    }
  })

  const filterDaycare = daycareDaysAll.map(({ id, day, dog, extract, typeDay, paid }) => ({
    id,
    date: dayjs(day.date),
    dogName: dog != null ? dog.name : "",
    notes: extract != null ? extract.description : "",
    typeDay: typeDay,
    paid: paid

  }))

  const receives = await prisma.extract.groupBy({
      by: ['date', 'ownerId', 'type'],
      where: {
        ownerId: ownerId,
        done: true,
      },
      orderBy: {
        date: "desc",
      },
      _count: { id: true },
      _sum: {
        value: true,
      },
      take: 20,
    })

  const filterReceives = receives.map(({ date, type, _sum }) => ({
    date: dayjs(date),
    type: type,
    value: _sum.value
  }))

  return { extracts: filterExtracts, owner: ownerInfo, bookings: filterBookings, totalPays: totalPays, todayAttendance: todayAttendance, daycareDays: filterDaycare, receives: filterReceives }
}

async function getTotalHandle(request: FastifyRequest<{ Querystring: TotalOwnerInput }>, reply: FastifyReply) {
  try {
    return await getTotalOwner(request.query)
  } catch (err) {
    reply.code(400).send('Error in get the total by other')
  }
}

async function ownerPayHandle(request: FastifyRequest<{ Body: PayOwnerInput }>, reply: FastifyReply) {
  try {
    const { value } = request.body
    if (value <= 0) {
      return reply.code(400).send('Value needs to be bigger than 0')
    }
    return await addValueExtract(request.body)
  } catch (err) {
    console.log(err)
    reply.code(400).send('Error in payment')
  }
}

async function updatePaymentHandle(request: FastifyRequest<{ Body: UpdatePaymentInput, Querystring: { id: number } }>, reply: FastifyReply) {
  try {
    return await updatePayment(request.body, request.query.id)
  } catch (err) {
    console.log(err)
    reply.code(400).send('Error update payment')
  }
}

async function updatePaymentPaidHandle(request: FastifyRequest<{ Body: PaidOwnerInput, Querystring: { id: number } }>, reply: FastifyReply) {
  try {
    return await addValuePaidExtract(request.body, request.query.id)
  } catch (err) {
    console.log(err)
    reply.code(400).send('Error update payment')
  }
}

async function deletePaymentHandle(request: FastifyRequest<{ Querystring: { id: number } }>, reply: FastifyReply) {
  try {
    return await deletePayment(request.query.id)
  } catch (err) {
    console.log(err)
    reply.code(400).send('Error in delete payment')
  }
}

async function getTotalOwner(input: TotalOwnerInput) {
  const { owner_id } = input

  let total = await prisma.extract.aggregate({
    _sum: {
      value: true,
    },
    where: {
      ownerId: owner_id
    }
  })

  return ({ total: total._sum.value })
}

async function addValueExtract(input: PayOwnerInput) {
  const { owner_id, value, description, newCustomer, customerName, customerPhone, paid, paidValue, typePaid } = input

  var date = dayjs().toISOString()

  const totalValue = value - (paid ? Number(paidValue) : 0);
  let extract = null

  if (newCustomer) {
    extract = await prisma.extract.create({
      data: {
        Owner: {
          create: {
            name: String(customerName),
            phoneOne: String(customerPhone),
            type: 'D'
          }
        },
        value,
        totalValue: totalValue,
        done: paid,
        paidValue: paid ? paidValue : 0,
        type: paid ? typePaid : null,
        description,
        date
      },
      include: {
        Owner: true
      }
    })
  } else {
    if (owner_id == null || owner_id == 0)
      throw new Error('Owner was not selected')

    extract = await prisma.extract.create({
      data: {
        Owner: {
          connect: {
            id: owner_id
          }
        },
        value,
        totalValue: totalValue,
        done: paid,
        paidValue: paid ? paidValue : 0,
        type: paid ? typePaid : null,
        description,
        date
      },
      include: {
        Owner: true
      }
    })
  }

  if (paid) {
    await updateTillHandle(extract.Owner.type == null ? 'D' : extract.Owner.type, String(typePaid), value, Number(paidValue))
  }

  return extract
}

async function addValuePaidExtract(input: PaidOwnerInput, id: number) {
  const { value, description, paidValue, done, typePaid } = input

  if (paidValue < value) {
    return new Error('Paid value needs to be bigger than the sales value')
  }

  var date = dayjs().toISOString()
  const totalValue = value - paidValue;

  const extract = await prisma.extract.update({
    where: {
      id: Number(id),
    },
    data: {
      description,
      value,
      date,
      paidValue,
      totalValue,
      done,
      type: typePaid
    },
    include: {
      Owner: true
    }
  })

  await updateTillHandle(extract.Owner.type == null ? 'D' : extract.Owner.type, typePaid, value, paidValue)
  return extract
}

async function updatePayment(input: UpdatePaymentInput, id: number) {

  const { description, sales, paid, typePaid, paidValue } = input
  var date = dayjs().toISOString()

  const totalValue = Number(sales) - (paid ? Number(paidValue) : 0);

  const type = typePaid != null ? (typePaid.toUpperCase().includes('REV') ? 'REV' : typePaid.toUpperCase()) : typePaid

  const extract = await prisma.extract.update({
    where: {
      id: Number(id),
    },
    data: {
      description,
      value: sales,
      totalValue: totalValue,
      done: paid,
      paidValue: paid ? paidValue : 0,
      type: paid ? type : null,
      date
    }
  })
  return extract
}

async function deletePayment(id: number) {
  const deletePayment = await prisma.extract.delete({
    where: {
      id: Number(id)
    },
  })
  return deletePayment

}


async function ownerPayingAllHandle(request: FastifyRequest<{ Body: CreatePaymentOwnerAllInput }>, reply: FastifyReply) {
  try {
    //Paying list owed
    var moneyReturned = await ownerPayingAll(request.body)
    return reply.code(200).send(moneyReturned)
  } catch (err) {
    console.log(err)
    reply.code(400).send('Error in payment')
  }
}

async function ownerPayingAll(input: CreatePaymentOwnerAllInput) {
  const { ownerId, salesValue, paidValue, typePaid } = input

  /*if (paidValue < salesValue) {
    return new Error('Paid value needs to be bigger than the sales value')
  }*/
  if (paidValue == 0) {
    return new Error('Paid value needs to be bigger than zero')
  }
  if (typePaid.toUpperCase() != 'CASH') {
    if (paidValue > salesValue) {
      return new Error('Card or Rev: Paid value needs to be less or the same than the sales value')
    }
  }

  const owner = await prisma.owner.findUnique({
    where: {
      id: ownerId
    }
  })

  const extracts = await prisma.extract.findMany({
    where: {
      ownerId: Number(ownerId),
      done: false,
    },
    orderBy: {
      id: 'asc'
    }
  })
  var date = dayjs().toISOString()
  var sumPaids = 0
  var paidValues = paidValue
  for (let index = 0; index < extracts.length; index++) {
    if (Number(extracts[index].value) <= paidValues) {
      if (extracts[index].attendanceId != null) {
        await prisma.extract.update({
          where: { id: extracts[index].id },
          data: {
            paidValue: extracts[index].value,
            totalValue: 0,
            done: true,
            date,
            type: typePaid,
            attendance: {
              connect: {
                id: Number(extracts[index].attendanceId)
              },
              update: {
                paid: true
              }
            },
          }
        })
      } else if (extracts[index].bookingId != null) {
        await prisma.extract.update({
          where: { id: extracts[index].id },
          data: {
            paidValue: extracts[index].value,
            totalValue: 0,
            done: true,
            date,
            type: typePaid,
            booking: {
              connect: {
                id: Number(extracts[index].bookingId)
              },
              update: {
                status: 'done'
              }
            }
          }
        })
      } else {
        await prisma.extract.update({
          where: { id: extracts[index].id },
          data: {
            paidValue: extracts[index].value,
            totalValue: 0,
            done: true,
            date,
            type: typePaid,
          }
        })
      }
      
      if(extracts[index].bookingId != null) {
        await updateTillHandle('G', typePaid, Number(extracts[index].value), Number(extracts[index].value))
      }else{
        paidValues = paidValues - Number(extracts[index].value)
        sumPaids = sumPaids + Number(extracts[index].value)
      }
    }
  }
  if (sumPaids <= 0)
    await updateTillHandle(owner?.type == null ? 'D' : owner.type, typePaid, salesValue, sumPaids)
  return paidValues
}


async function ownerExtractPayingAllHandle(request: FastifyRequest<{ Body: CreatePaymentOwnerExtractInput }>, reply: FastifyReply) {
  try {
    //Paying list owed
    var moneyReturned = await ownerPayingExtract(request.body)
    return reply.code(200).send(moneyReturned)
  } catch (err) {
    console.log(err)
    reply.code(400).send('Error in payment')
  }
}

async function ownerPayingExtract(input: CreatePaymentOwnerExtractInput) {
  const { id, salesValue, paidValue, typePaid } = input

  if (paidValue < salesValue) {
    return new Error('Paid value needs to be bigger than the sales value')
  }
  if (paidValue == 0) {
    return new Error('Paid value needs to be bigger than zero')
  }
  if (typePaid.toUpperCase() != 'CASH') {
    if (paidValue > salesValue) {
      return new Error('Card or Rev: Paid value needs to be less or the same than the sales value')
    }
  }

  var extract = await prisma.extract.findUnique({
    where: {
      id: Number(id)
    },
    include: {
      Owner: true,
    }
  })

  if (extract == null)
    throw Error('Payment not found')

  var date = dayjs().toISOString()

  if (extract.attendanceId != undefined && extract.attendanceId != null) {
    extract = await prisma.extract.update({
      where: { id: extract.id },
      data: {
        paidValue: extract.value,
        totalValue: 0,
        done: true,
        date,
        type: typePaid,
        attendance: {
          connect: {
            id: Number(extract.attendanceId)
          },
          update: {
            paid: true
          }
        },
      },
      include: {
        Owner:true
      }
    })
  } else if (extract.bookingId != undefined && extract.bookingId != null) {
    extract = await prisma.extract.update({
      where: { id: extract.id },
      data: {
        paidValue: extract.value,
        totalValue: 0,
        done: true,
        date,
        type: typePaid,
        booking: {
          connect: {
            id: Number(extract.bookingId)
          },
          update: {
            status: 'done'
          }
        }
      },
      include: {
        Owner:true
      }
    })
  } else {
    extract = await prisma.extract.update({
      where: { id: extract.id },
      data: {
        paidValue: extract.value,
        totalValue: 0,
        done: true,
        date,
        type: typePaid,
      },
      include: {
        Owner:true
      }
    })
  }

  if(extract.bookingId != null) {
    await updateTillHandle('G', String(typePaid), Number(salesValue), Number(paidValue))
  }else{    
    await updateTillHandle(extract.Owner.type == null ? 'D' : extract.Owner.type, String(typePaid), Number(salesValue), Number(paidValue))
  }
  return extract
}

async function getLastTillChangesHandle(request: FastifyRequest, reply: FastifyReply) {
  try {
    return await getLastTillChanges()
  } catch (err) {
    console.log(err)
    reply.code(400).send('Error in getting last changes till')
  }
}

async function getLastTillChanges() {
  var lastDaycareChanges = await prisma.till.findMany({
    where: {
      type: 'D'
    },
    orderBy: {
      id: 'desc',
    },
    take: 3,
  })

  var lastGroomingChanges = await prisma.till.findMany({
    where: {
      type: 'G'
    },
    orderBy: {
      id: 'desc',
    },
    take: 3,
  })

  var lastAllChanges = await prisma.till.findMany({
    orderBy: {
      id: 'desc',
    },
    take: 100,
  })

  return { daycare: lastDaycareChanges, grooming: lastGroomingChanges, all: lastAllChanges }
}

async function creatingNewTillChangeHandle(request: FastifyRequest<{ Body: CreateNewTillInput }>, reply: FastifyReply) {
  try {
    return await creatingNewTillChanges(request.body)
  } catch (err) {
    console.log(err)
    reply.code(400).send('Error in creating new till change')
  }
}

async function creatingNewTillChanges(input: CreateNewTillInput) {

  const { newValue, description, type } = input
  const tillChange = await prisma.till.create({
    data: {
      date: dayjs(new Date()).toISOString(),
      value: newValue,
      valueStarted: newValue,
      valueCard: 0,
      valueOther: 0,
      description: description,
      type: type
    }
  })

  return tillChange
}

async function changingNewTillChangeHandle(request: FastifyRequest<{ Body: ChangingLastTillInput }>, reply: FastifyReply) {
  try {
    return await changingNewTillChanges(request.body)
  } catch (err) {
    console.log(err)
    reply.code(400).send('Error in changing till values')
  }
}

async function changingNewTillChanges(input: ChangingLastTillInput) {

  const { newValue, description, type, typePaid } = input

  const tillLast = await prisma.till.findFirst({
    where: {
      type: type
    },
    orderBy: {
      id: 'desc',
    },
    select: {
      id: true,
      value: true,
      valueCard: true,
      valueOther: true
    }
  })

  var tillChange = null
  if (typePaid.toUpperCase().includes('REV')) {
    var value = 0
    if (description.toUpperCase().includes('DEDUCT'))
      value = Number(tillLast?.valueOther) - newValue
    else
      value = Number(tillLast?.valueOther) + newValue

    tillChange = await prisma.till.update({
      where: {
        id: tillLast?.id
      },
      data: {
        valueOther: value,
      }
    })

  } else if (typePaid.toUpperCase().includes('CARD')) {
    var value = 0
    if (description.toUpperCase().includes('DEDUCT'))
      value = Number(tillLast?.valueCard) - newValue
    else
      value = Number(tillLast?.valueCard) + newValue

    tillChange = await prisma.till.update({
      where: {
        id: tillLast?.id
      },
      data: {
        valueCard: value,
      }
    })
  } else {
    var value = 0
    if (description.toUpperCase().includes('DEDUCT'))
      value = Number(tillLast?.value) - newValue
    else
      value = Number(tillLast?.value) + newValue

    tillChange = await prisma.till.update({
      where: {
        id: tillLast?.id
      },
      data: {
        value: value,
      }
    })
  }

  return tillChange
}


export async function updateTillHandle(typeTill: string, type: string, value: number, valuePaid: number) {
  try {
    /*if(type != 'CASH') {
      if(valuePaid != value) {
        throw new Error('Value Paid must be the same than the sales')
      }
    }*/

    const till = await prisma.till.findFirst({
      where: {
        type: typeTill,
      },
      orderBy: {
        id: 'desc'
      }
    })

    if (type == 'REV') {
      await prisma.till.update({
        where: {
          id: till?.id
        },
        data: {
          valueOther: (Number(till?.valueOther) + Number(valuePaid))
        }
      })
    }

    if (type == 'CARD') {
      await prisma.till.update({
        where: {
          id: till?.id
        },
        data: {
          valueCard: (Number(till?.valueCard) + Number(valuePaid))
        }
      })
    }

    if (type == 'CASH') {
      await prisma.till.update({
        where: {
          id: till?.id
        },
        data: {
          value: (Number(till?.value) + (valuePaid)) + ((value) - (valuePaid))
        }
      })
    }

  } catch (e: any) {
    throw new Error('Error in updating till: ' + e.message)
  }
}

async function getLastPreviousPaymentHandle(request: FastifyRequest<{ Querystring: { all: boolean, done: boolean, skip: number, } }>, reply: FastifyReply) {
  try {
    return await getLastPreviousPayment(request, reply)
  } catch (err) {
    console.log(err)
    reply.code(400).send('Error in getting last payments')
  }
}

async function getLastPreviousPayment(request: FastifyRequest<{ Querystring: { all: boolean, done: boolean, skip: number } }>, reply: FastifyReply) {

  const { all, done, skip } = request.query

  var lastPayments = null
  if (all == true) {
    lastPayments = await prisma.extract.groupBy({
      by: ['date', "ownerId"],
      orderBy: {
        date: "desc",
      },
      _count: { id: true },
      _sum: {
        value: true,
        paidValue: true,
        totalValue: true
      },
      take: 100,
      skip: skip
    })
  } else {
    lastPayments = await prisma.extract.groupBy({
      by: ['date', "ownerId"],
      orderBy: {
        date: "desc",
      },
      where: {
        done: done
      },
      _count: { id: true },
      _sum: {
        value: true,
        paidValue: true,
        totalValue: true
      },
      take: 100,
      skip: skip
    })
  }


  let ownerIds = lastPayments.map(pay => pay.ownerId);

  var pays = await prisma.owner.findMany({
    where: {
      id: {
        in: ownerIds
      }
    },
    include: {
      dogs: {
        select: {
          name: true,
          nickname: true
        }
      }
    }
  })

  var listPayments: { id: number; date: string; name: string; dogsName: string, extracts: number; value: Decimal | null; paidValue: Decimal | null; totalValue: Decimal | null; type: string | null; }[] = []
  lastPayments.forEach((element, index) => {
    const pay = pays.find(p => p.id === element.ownerId) ?? null;
    if (pay != null) {
      listPayments.push({
        id: pay.id,
        date: dayjs(element.date).toISOString(),
        name: pay.name,
        dogsName: pay.dogs.map(dog => dog.nickname != undefined && dog.nickname != null && dog.nickname.trim() != "" ? dog.nickname : dog.name).join(' - '),
        extracts: element._count.id,
        value: element._sum.value,
        paidValue: element._sum.paidValue,
        totalValue: element._sum.totalValue,
        type: pay.type,
      })
    }
  })

  return listPayments;
}