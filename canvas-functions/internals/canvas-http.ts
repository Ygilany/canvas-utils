import 'dotenv/config'

const baseUrl = process.env.CANVAS_API_DOMAIN
const token = process.env.CANVAS_API_TOKEN

const getRequest = (url: string) => fetch(`${baseUrl}${url}`, {
  'method': 'GET',
  'headers': {
    'Authorization': 'Bearer ' + token,
    'Content-Type': 'application/json'
  }
}).then(response => response)

const postRequest = (url: string, body: any) => fetch(`${baseUrl}${url}`, {
  'method': 'POST',
  'body': JSON.stringify(body),
  'headers': {
    'Authorization': 'Bearer ' + token,
    'Content-Type': 'application/json'
  }
}).then(response => response).catch(error => {
  console.error(error);
  throw error;
});

const putRequest = (url: string, body: any) => fetch(`${baseUrl}${url}`, {
  'method': 'PUT',
  'body': JSON.stringify(body),
  'headers': {
    'Authorization': 'Bearer ' + token,
    'Content-Type': 'application/json'
  }
}).then(response => response)

const deleteRequest = (url: string) => fetch(`${baseUrl}${url}`, {
  'method': 'DELETE',
  'headers': {
    'Authorization': 'Bearer ' + token,
    'Content-Type': 'application/json'
  }
}).then(response => response)

export { getRequest as get, postRequest as post, putRequest as put, deleteRequest as delete }