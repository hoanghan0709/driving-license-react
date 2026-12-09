import axios, { isAxiosError, type AxiosResponse } from 'axios'
import { z, type ZodType } from 'zod'

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/backend',
  timeout: 10_000,
  headers: { Accept: 'application/json' },
})

const envelopeSchema = z.looseObject({
  status_code: z.number().int().min(100).max(599),
  data: z.unknown(),
  message: z.string().optional(),
}).refine((body) => Object.hasOwn(body, 'data'), { path: ['data'], error: 'Missing response data' })

export function dataSchema<T>(schema: ZodType<T>) {
  return z.object({ data: schema }).transform(({ data }) => data)
}

export function parseResponse<T>(schema: ZodType<T>, response: AxiosResponse<unknown>, legacySchema?: ZodType<T>) {
  if (legacySchema && typeof response.data === 'object' && response.data !== null
    && !Object.hasOwn(response.data, 'status_code')) {
    return legacySchema.parse(response.data)
  }
  const body = envelopeSchema.parse(response.data)
  if (body.status_code !== response.status) {
    throw new Error('status_code does not match the HTTP response')
  }
  return schema.parse(body)
}

export function apiError(error: unknown): { statusCode?: number; message?: string } {
  if (!isAxiosError(error) || !error.response) return {}
  const { data, status } = error.response
  const parsed = envelopeSchema.safeParse(data)
  if (parsed.success && parsed.data.status_code === status) {
    return { statusCode: parsed.data.status_code, message: parsed.data.message }
  }
  return { statusCode: status }
}
