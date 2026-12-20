import { ApolloClient, InMemoryCache, createHttpLink } from '@apollo/client'

const httpLink = createHttpLink({
  uri: import.meta.env.VITE_CATALOG_URL || 'http://localhost:8081/query',
})

export const catalogClient = new ApolloClient({
  link: httpLink,
  cache: new InMemoryCache(),
})
