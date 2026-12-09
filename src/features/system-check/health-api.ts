import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { apiClient, dataSchema, parseResponse } from '../../services/api-client'

const healthSchema = dataSchema(z.object({ status: z.literal('ok') }))

export const healthQueryOptions = queryOptions({
  queryKey: ['backend-health'],
  queryFn: async ({ signal }) => {
    const response = await apiClient.get<unknown>('/health', { signal })
    return parseResponse(healthSchema, response)
  },
  enabled: false,
  retry: false,
  networkMode: 'always',
})
