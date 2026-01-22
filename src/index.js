const express = require('express');
const cors = require('cors');

const { v4: uuidv4, validate } = require('uuid');

const app = express();
app.use(express.json());
app.use(cors());

const users = [];

function checksExistsUserAccount(request, response, next) {
  
  const { username } = request.headers;
  // .some() = retorna um boolean // .find() traz qual o que voce ta comparando
  const usernameAlreadyExists = users.find((user) => user.username === username);

  if (!usernameAlreadyExists) return response.status(400).json({ error: 'Username not Found' });
  
  request.user = usernameAlreadyExists;

  return next();

}

function checksCreateTodosUserAvailability(request, response, next) {

  const {user} = request;
  const countTodo = user.todos.length

  if(user.pro === true) return response.status(403).json({error: "Não é possivel criar com um plano Pro."})
  if(countTodo >= 10) return response.status(403).json({error: "Não é possivel criar mais de 10 TODOS."})

  response.user = request;

  return next();
}

function checksTodoExists(request, response, next) {

  const {username} = request.headers;
  const {id} = request.params;
  
  const findUsername = users.find((users) => users.username === username);

  console.log("findUsername",findUsername)

  const findTodoId = findUsername.todos.find((todos)=> todos.id === id);

  if(!findTodoId) return response.status(400).json({ error: 'Todo not Found' }); 

  request.todo = findTodoId;

  return next();

}

function findUserById(request, response, next) {
  const {id} = request.params;

  const findId = users.find((user)=> user.id === id)

  if(!findId) return response.status(400).json({ error: 'User not Found' });

  request.user = findId;

  return next();

}

app.post('/users', (request, response) => {
  const { name, username } = request.body;

  const usernameAlreadyExists = users.some((user) => user.username === username);

  if (usernameAlreadyExists) {
    return response.status(400).json({ error: 'Username already exists' });
  }

  const user = {
    id: uuidv4(),
    name,
    username,
    pro: false,
    todos: []
  };

  users.push(user);

  return response.status(201).json(user);
});

app.get('/users/:id', findUserById, (request, response) => {
  const { user } = request;

  return response.json(user);
});

app.patch('/users/:id/pro', findUserById, (request, response) => {
  const { user } = request;

  if (user.pro) {
    return response.status(400).json({ error: 'Pro plan is already activated.' });
  }

  user.pro = true;

  return response.json(user);
});

app.get('/todos', checksExistsUserAccount, (request, response) => {
  const { user } = request;

  return response.json(user.todos);
});

app.post('/todos', checksExistsUserAccount, checksCreateTodosUserAvailability, (request, response) => {
  const { title, deadline } = request.body;
  const { user } = request;

  const newTodo = {
    id: uuidv4(),
    title,
    deadline: new Date(deadline),
    done: false,
    created_at: new Date()
  };

  user.todos.push(newTodo);

  return response.status(201).json(newTodo);
});

app.put('/todos/:id',checksExistsUserAccount, checksTodoExists, (request, response) => {
  const { title, deadline } = request.body;
  const { todo } = request;

  todo.title = title;
  todo.deadline = new Date(deadline);

  return response.json(todo);
});

app.patch('/todos/:id/done', checksTodoExists, (request, response) => {
  const { todo } = request;

  todo.done = true;

  return response.json(todo);
});

app.delete('/todos/:id', checksExistsUserAccount, checksTodoExists, (request, response) => {
  const { user, todo } = request;

  const todoIndex = user.todos.indexOf(todo);

  if (todoIndex === -1) {
    return response.status(404).json({ error: 'Todo not found' });
  }

  user.todos.splice(todoIndex, 1);

  return response.status(204).send();
});

module.exports = {
  app,
  users,
  checksExistsUserAccount,
  checksCreateTodosUserAvailability,
  checksTodoExists,
  findUserById
};