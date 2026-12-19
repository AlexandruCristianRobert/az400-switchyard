export const choice = (label, feedback) => ({ label, feedback })

export const learn = (label, path) => ({
  label,
  url: 'https://learn.microsoft.com/en-us/' + path
})

export const azureDevOps = (label, path) =>
  learn(label, 'azure/devops/' + path + '?view=azure-devops')

export const github = (label, path) => ({
  label,
  url: 'https://docs.github.com/en/' + path
})
