import { object, string } from 'yup'
import { authRequest } from './authRequest'
import { PATH } from './path'

const productImageResponseSchema = object({
  url: string().trim().required(),
})
  .required()
  .strict()

export const uploadProductImage = (formData: FormData) =>
  authRequest
    .post(PATH.cms.productImage, { body: formData })
    .json(productImageResponseSchema)
